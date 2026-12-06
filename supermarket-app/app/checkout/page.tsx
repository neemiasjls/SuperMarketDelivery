'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, ShoppingCart } from 'lucide-react'
import type { DeliveryDay, PaymentMethod } from '@/types'
import { api, ApiError } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { formatDeliveryDate } from '@/lib/shop'
import {
  emptyAddress, parseMoney, pickFields, validateAddress, valuesToAddress,
  type AddressValues, type FieldErrors,
} from '@/lib/checkout-forms'
import { estimateTotals } from '@/lib/checkout-totals'
import { useCartStore, type CartChanges } from '@/store/cartStore'
import { useAuthStore } from '@/store/authStore'
import { LoginGate, PageLoading } from '@/components/account/LoginGate'
import { CheckoutSteps, CHECKOUT_STEPS, type CheckoutStep } from '@/components/checkout/CheckoutSteps'
import { AddressStep, NEW_ADDRESS } from '@/components/checkout/AddressStep'
import { DeliveryStep, type DeliveryChoice } from '@/components/checkout/DeliveryStep'
import { PaymentStep } from '@/components/checkout/PaymentStep'
import { ReviewStep } from '@/components/checkout/ReviewStep'
import { OrderSummary } from '@/components/checkout/OrderSummary'
import { CartChangesNotice, hasCartChanges } from '@/components/checkout/CartChangesNotice'

export default function CheckoutPage() {
  return (
    <LoginGate
      title="Entre para finalizar a compra"
      description="Seu carrinho fica guardado. Depois de entrar, você continua daqui."
      autoOpen
    >
      <Checkout />
    </LoginGate>
  )
}

const stepIndex = (s: CheckoutStep) => CHECKOUT_STEPS.findIndex(x => x.id === s)

function Checkout() {
  const router = useRouter()
  const items = useCartStore(s => s.items)
  const syncWithServer = useCartStore(s => s.syncWithServer)
  const clearCart = useCartStore(s => s.clearCart)
  const openCart = useCartStore(s => s.openCart)
  const addresses = useAuthStore(s => s.addresses)
  const refresh = useAuthStore(s => s.refresh)
  const openLogin = useAuthStore(s => s.openLogin)

  const [step, setStep] = useState<CheckoutStep>('address')
  const [reached, setReached] = useState(0)

  // Conferência do carrinho com a loja ao entrar.
  const [syncing, setSyncing] = useState(true)
  const [changes, setChanges] = useState<CartChanges | null>(null)
  const [changesTitle, setChangesTitle] = useState('')

  // Endereço: null = usar o padrão (ou o formulário, se não houver salvos).
  const [addressChoice, setAddressChoice] = useState<string | null>(null)
  const [values, setValues] = useState<AddressValues>(emptyAddress)
  const [addressErrors, setAddressErrors] = useState<FieldErrors>({})
  const [saveAddress, setSaveAddress] = useState(true)
  const [savingAddress, setSavingAddress] = useState(false)
  const [addressError, setAddressError] = useState('')

  // Entrega
  const [days, setDays] = useState<DeliveryDay[]>([])
  const [slotsLoading, setSlotsLoading] = useState(true)
  const [slotsError, setSlotsError] = useState('')
  const [day, setDay] = useState('')
  const [choice, setChoice] = useState<DeliveryChoice | null>(null)
  const [deliveryError, setDeliveryError] = useState('')

  // Pagamento
  const [method, setMethod] = useState<PaymentMethod | null>(null)
  const [changeFor, setChangeFor] = useState('')
  const [changeError, setChangeError] = useState('')
  const [paymentError, setPaymentError] = useState('')

  // Revisão
  const [notes, setNotes] = useState('')
  const [notesError, setNotesError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [placed, setPlaced] = useState(false)
  const sending = useRef(false)

  const synced = useRef(false)
  useEffect(() => {
    if (synced.current) return
    synced.current = true
    syncWithServer()
      .then(c => {
        if (hasCartChanges(c)) {
          setChanges(c)
          setChangesTitle('Atualizamos seu carrinho com os preços e o estoque de agora.')
        }
      })
      // Sem conexão aqui não bloqueia: o servidor confere tudo de novo ao criar o pedido.
      .catch(() => {})
      .finally(() => setSyncing(false))
  }, [syncWithServer])

  const loadSlots = useCallback(() => api.delivery.slots().then(
    ({ data }) => {
      setDays(data)
      setSlotsError('')
      setSlotsLoading(false)
    },
    (err: unknown) => {
      setSlotsError(err instanceof ApiError ? err.message : 'Não foi possível carregar os horários de entrega.')
      setSlotsLoading(false)
    },
  ), [])

  useEffect(() => {
    void loadSlots()
  }, [loadSlots])

  function reloadSlots() {
    setSlotsLoading(true)
    setSlotsError('')
    void loadSlots()
  }

  // ── Valores derivados ────────────────────────────────────────────────────────
  const defaultAddressId = addresses.find(a => a.isDefault)?.id ?? addresses[0]?.id
  const selected =
    addressChoice && (addressChoice === NEW_ADDRESS || addresses.some(a => a.id === addressChoice))
      ? addressChoice
      : defaultAddressId ?? NEW_ADDRESS
  const savedAddress = addresses.find(a => a.id === selected)
  const chosenAddress = savedAddress
    ? {
        label: savedAddress.label, street: savedAddress.street, number: savedAddress.number,
        complement: savedAddress.complement ?? null, neighborhood: savedAddress.neighborhood,
        city: savedAddress.city, state: savedAddress.state, zipCode: savedAddress.zipCode,
      }
    : valuesToAddress(values)

  const activeDay = day || days.find(d => d.windows.some(w => w.available))?.date || days[0]?.date || ''
  const choiceDay = choice ? days.find(d => d.date === choice.date) : undefined
  const choiceWindow = choice ? choiceDay?.windows.find(w => w.id === choice.windowId) : undefined
  // Se as janelas forem recarregadas e a escolhida lotar, a escolha deixa de valer.
  const validChoice = choice && choiceWindow?.available ? choice : null
  const deliveryLabel = choiceDay && choiceWindow
    ? `${choiceDay.label} (${formatDeliveryDate(choiceDay.date)}), das ${choiceWindow.label}`
    : ''

  const totals = estimateTotals(items, method)
  const cashTotal = estimateTotals(items, 'cash').total
  const changeValue = method === 'cash' ? parseMoney(changeFor) : null

  // ── Navegação ────────────────────────────────────────────────────────────────
  function goTo(next: CheckoutStep) {
    setStep(next)
    setReached(r => Math.max(r, stepIndex(next)))
    window.scrollTo({ top: 0 })
  }

  async function continueFromAddress() {
    setAddressError('')
    if (selected !== NEW_ADDRESS) {
      goTo('delivery')
      return
    }
    const errors = validateAddress(values)
    setAddressErrors(errors)
    if (Object.keys(errors).length) {
      setAddressError('Confira os campos destacados.')
      return
    }
    if (!saveAddress || addresses.length >= 10) {
      goTo('delivery')
      return
    }
    setSavingAddress(true)
    try {
      const { address } = await api.addresses.create(valuesToAddress(values))
      await refresh()
      setAddressChoice(address.id)
      setValues(emptyAddress)
      goTo('delivery')
    } catch (err) {
      if (err instanceof ApiError) {
        setAddressErrors(err.fields)
        setAddressError(`${err.message} Se preferir, desmarque "Salvar este endereço" para usar só neste pedido.`)
      } else {
        setAddressError('Não foi possível salvar o endereço. Tente de novo.')
      }
    } finally {
      setSavingAddress(false)
    }
  }

  function continueFromDelivery() {
    if (!validChoice) {
      setDeliveryError('Escolha um horário de entrega disponível.')
      return
    }
    setDeliveryError('')
    goTo('payment')
  }

  function continueFromPayment() {
    setPaymentError('')
    setChangeError('')
    if (!method) {
      setPaymentError('Escolha a forma de pagamento.')
      return
    }
    if (method === 'cash' && changeFor.trim()) {
      if (changeValue === null || changeValue <= 0) {
        setChangeError('Informe um valor válido, como 100,00')
        return
      }
      if (changeValue < cashTotal) {
        setChangeError(`O valor precisa ser igual ou maior que o total estimado de ${formatCurrency(cashTotal)}`)
        return
      }
    }
    goTo('review')
  }

  async function submit() {
    if (sending.current || !method || !validChoice) return
    sending.current = true
    setSubmitting(true)
    setSubmitError('')
    setNotesError('')
    try {
      const { order } = await api.orders.create({
        items: items.map(i => ({ productId: i.product.id, quantity: i.quantity })),
        paymentMethod: method,
        changeFor: method === 'cash' ? changeValue : null,
        deliveryDate: validChoice.date,
        deliveryWindow: validChoice.windowId,
        address: chosenAddress,
        notes: notes.trim() || null,
      })
      // Mantém "sending" travado: a página vai mudar e não pode haver segundo envio.
      setPlaced(true)
      clearCart()
      router.replace(`/meus-pedidos/${encodeURIComponent(order.id)}`)
      return
    } catch (err) {
      await handleSubmitError(err)
    }
    sending.current = false
    setSubmitting(false)
  }

  async function handleSubmitError(err: unknown) {
    if (!(err instanceof ApiError)) {
      setSubmitError('Não foi possível enviar o pedido. Tente de novo.')
      return
    }
    const { status, fields, details, message } = err

    if (status === 409 && (Array.isArray(details.unavailable) || Array.isArray(details.outOfStock))) {
      const c = await syncWithServer().catch(() => null)
      setChanges(c && hasCartChanges(c) ? c : { removed: [], reduced: [], priceChanged: [] })
      setChangesTitle(`${message} Ajustamos seu carrinho: confira antes de confirmar.`)
      setSubmitError(message)
      openCart()
      return
    }
    if (status === 409 && details.slotUnavailable) {
      setChoice(null)
      setDeliveryError(message)
      reloadSlots()
      goTo('delivery')
      return
    }
    if (status === 400 && Object.keys(fields).length) {
      const addr = pickFields(fields, 'address.')
      if (Object.keys(addr).length) {
        if (selected === NEW_ADDRESS) setAddressErrors(addr)
        setAddressError(selected === NEW_ADDRESS
          ? 'Confira os campos do endereço.'
          : 'Este endereço salvo está incompleto. Escolha outro ou corrija em Minha conta.')
        goTo('address')
        return
      }
      if (fields.changeFor) {
        setChangeError(fields.changeFor)
        setPaymentError(message)
        goTo('payment')
        return
      }
      if (fields.deliveryDate || fields.deliveryWindow) {
        setDeliveryError('Escolha o horário de entrega de novo.')
        goTo('delivery')
        return
      }
      if (fields.notes) setNotesError(fields.notes)
    }
    if (status === 401) {
      // A sessão expirou: o carrinho continua guardado e a pessoa volta para cá ao entrar.
      openLogin()
      return
    }
    // 429 (muitos pedidos em andamento ou limite de tentativas) e demais: mensagem do servidor.
    setSubmitError(message)
  }

  // ── Telas ────────────────────────────────────────────────────────────────────
  if (placed) return <PageLoading label="Pedido criado. Abrindo os detalhes…" />

  if (!items.length) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        {changes && hasCartChanges(changes) && (
          <div className="text-left"><CartChangesNotice changes={changes} title={changesTitle} onClose={() => setChanges(null)} /></div>
        )}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
          <ShoppingCart className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-ink mb-2">Seu carrinho está vazio</h1>
        <p className="text-gray-500 mb-6">Adicione produtos para fechar um pedido. Se você já pediu, acompanhe em Meus pedidos.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/ofertas" className="inline-flex h-11 items-center justify-center px-5 rounded-xl bg-leaf-700 text-white font-semibold hover:bg-leaf-800 transition-colors">Ver ofertas da semana</Link>
          <Link href="/meus-pedidos" className="inline-flex h-11 items-center justify-center px-5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:border-leaf-600">Meus pedidos</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-3xl md:text-4xl font-extrabold text-ink mb-4">Finalizar compra</h1>
      <CheckoutSteps current={step} reached={reached} onGo={goTo} />

      {syncing && (
        <p role="status" className="mb-5 flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" /> Conferindo preços e estoque com a loja…
        </p>
      )}
      {changes && (hasCartChanges(changes) || changesTitle) && (
        <CartChangesNotice changes={changes} title={changesTitle} onClose={() => setChanges(null)} />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
        <div>
          {step === 'address' && (
            <AddressStep
              addresses={addresses}
              selected={selected}
              onSelect={id => { setAddressChoice(id); setAddressError('') }}
              values={values}
              errors={addressErrors}
              onChange={v => setValues(v)}
              save={saveAddress}
              onSaveChange={setSaveAddress}
              busy={savingAddress}
              error={addressError}
              onContinue={continueFromAddress}
            />
          )}
          {step === 'delivery' && (
            <DeliveryStep
              days={days}
              loading={slotsLoading}
              loadError={slotsError}
              onRetry={reloadSlots}
              day={activeDay}
              onDay={setDay}
              choice={validChoice}
              onChoose={c => { setChoice(c); setDeliveryError('') }}
              error={deliveryError}
              onBack={() => goTo('address')}
              onContinue={continueFromDelivery}
            />
          )}
          {step === 'payment' && (
            <PaymentStep
              method={method}
              onMethod={m => { setMethod(m); setPaymentError('') }}
              changeFor={changeFor}
              onChangeFor={v => { setChangeFor(v); setChangeError('') }}
              changeError={changeError}
              cashTotal={cashTotal}
              error={paymentError}
              onBack={() => goTo('delivery')}
              onContinue={continueFromPayment}
            />
          )}
          {step === 'review' && method && (
            <ReviewStep
              address={chosenAddress}
              deliveryLabel={deliveryLabel || 'Escolha um horário'}
              method={method}
              changeFor={changeValue}
              total={totals.total}
              notes={notes}
              onNotes={v => { setNotes(v); setNotesError('') }}
              notesError={notesError}
              error={submitError}
              submitting={submitting}
              disabled={syncing || !validChoice}
              onEdit={goTo}
              onBack={() => goTo('payment')}
              onSubmit={submit}
            />
          )}
        </div>
        <OrderSummary items={items} totals={totals} method={method} />
      </div>
    </div>
  )
}
