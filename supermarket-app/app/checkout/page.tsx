'use client'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MapPin, CreditCard, Clock, CheckCircle, Loader2, Zap, Landmark, Banknote, Lock, ShoppingCart, Check, AlertCircle } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/utils'
import { api } from '@/lib/api'

type Step = 'address' | 'delivery' | 'payment' | 'confirmation'

const DELIVERY_SLOTS = [
  { id: '1', label: 'Hoje', time: '14h - 16h', fee: 9.90 },
  { id: '2', label: 'Hoje', time: '16h - 18h', fee: 9.90 },
  { id: '3', label: 'Hoje', time: '18h - 20h', fee: 9.90 },
  { id: '4', label: 'Amanhã', time: '08h - 10h', fee: 9.90 },
  { id: '5', label: 'Amanhã', time: '10h - 12h', fee: 9.90 },
  { id: '6', label: 'Amanhã', time: '14h - 16h', fee: 0, freeLabel: 'Frete Grátis' },
]

const PAYMENT_METHODS = [
  { id: 'pix', label: 'PIX', icon: <Zap className="w-5 h-5 text-leaf-700" />, discount: 5 },
  { id: 'credit', label: 'Cartão de Crédito', icon: <CreditCard className="w-5 h-5 text-leaf-700" />, discount: 0 },
  { id: 'debit', label: 'Cartão de Débito', icon: <Landmark className="w-5 h-5 text-leaf-700" />, discount: 0 },
  { id: 'cash', label: 'Dinheiro', icon: <Banknote className="w-5 h-5 text-leaf-700" />, discount: 0 },
]

const inputCls = 'w-full h-11 bg-white border border-gray-300 rounded-xl px-3.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100'

export default function CheckoutPage() {
  const router = useRouter()
  const { items, getSubtotal, getTotal, clearCart } = useCartStore()
  const { user, openLogin } = useAuthStore()

  const [step, setStep] = useState<Step>('address')
  const [selectedSlot, setSelectedSlot] = useState('')
  const [selectedPayment, setSelectedPayment] = useState('')
  const [pixDiscount, setPixDiscount] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [placeError, setPlaceError] = useState('')
  const [orderId, setOrderId] = useState('')
  const [form, setForm] = useState({
    zipCode: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: 'SP'
  })

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-ink mb-2">Entre para finalizar a compra</h1>
        <p className="text-gray-500 mb-6">Seu carrinho fica guardado. Depois de entrar, você volta direto para cá.</p>
        <button
          onClick={openLogin}
          className="bg-leaf-700 text-white px-8 py-3 rounded-xl font-semibold hover:bg-leaf-800 transition-colors"
        >
          Entrar na minha conta
        </button>
      </div>
    )
  }

  if (items.length === 0 && step !== 'confirmation') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
          <ShoppingCart className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-ink mb-2">Seu carrinho está vazio</h1>
        <p className="text-gray-500 mb-6">Adicione produtos para fechar um pedido.</p>
        <Link href="/ofertas" className="inline-flex h-11 items-center px-5 rounded-xl bg-leaf-700 text-white font-semibold hover:bg-leaf-800 transition-colors">Ver ofertas da semana</Link>
      </div>
    )
  }

  const subtotal = getSubtotal()
  const slot = DELIVERY_SLOTS.find(s => s.id === selectedSlot)
  const deliveryFee = slot?.fee ?? 9.90
  const payment = PAYMENT_METHODS.find(p => p.id === selectedPayment)
  const pixValue = selectedPayment === 'pix' ? subtotal * 0.05 : 0
  const total = subtotal + deliveryFee - pixValue

  async function placeOrder() {
    setPlacing(true)
    setPlaceError('')
    try {
      const orderItems = items.map(({ product, quantity }) => ({
        productId: product.id,
        productName: product.name,
        productImage: product.image,
        price: product.price,
        unit: product.unit,
        quantity,
      }))

      const addr = user!.addresses[0] ?? {
        street: form.street, number: form.number, complement: form.complement,
        neighborhood: form.neighborhood, city: form.city, state: form.state, zipCode: form.zipCode,
      }

      const { order } = await api.orders.create({
        items: orderItems,
        paymentMethod: selectedPayment,
        deliveryDate: slot?.label,
        deliveryTime: slot?.time,
        deliveryFee: deliveryFee,
        address: addr,
      })

      setOrderId(order.id)
      clearCart()
      setStep('confirmation')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao finalizar pedido.'
      setPlaceError(msg)
    } finally {
      setPlacing(false)
    }
  }

  const steps: { key: Step; label: string }[] = [
    { key: 'address', label: 'Endereço' },
    { key: 'delivery', label: 'Entrega' },
    { key: 'payment', label: 'Pagamento' },
    { key: 'confirmation', label: 'Confirmação' },
  ]

  const stepIndex = steps.findIndex(s => s.key === step)

  if (step === 'confirmation') {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <div className="bg-white rounded-2xl shadow-sm p-10">
          <CheckCircle className="w-16 h-16 text-leaf-700 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-ink mb-2">Pedido recebido</h1>
          <p className="text-gray-500 mb-4">Seu pedido <strong>#{orderId}</strong> foi recebido com sucesso.</p>
          <div className="bg-leaf-50 rounded-xl p-4 mb-6 text-left space-y-1">
            <p className="text-sm text-leaf-800"><strong>Entrega:</strong> {slot?.label} às {slot?.time}</p>
            <p className="text-sm text-leaf-800"><strong>Pagamento:</strong> {payment?.label}</p>
            <p className="text-sm text-leaf-800"><strong>Total:</strong> {formatCurrency(total)}</p>
          </div>
          <p className="text-sm text-gray-500 mb-6">Avisaremos pelo WhatsApp quando o pedido sair para entrega.</p>
          <div className="flex gap-3">
            <Link
              href="/meus-pedidos"
              className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors text-sm"
            >
              Ver meus pedidos
            </Link>
            <Link
              href="/"
              className="flex-1 bg-leaf-700 text-white font-semibold py-3 rounded-xl hover:bg-leaf-800 transition-colors text-sm"
            >
              Continuar comprando
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl md:text-4xl font-extrabold text-ink mb-6">Finalizar compra</h1>

      {/* Progresso */}
      <ol className="grid grid-cols-3 gap-2 mb-8" aria-label="Etapas do pedido">
        {steps.slice(0, 3).map((s, i) => (
          <li key={s.key} aria-current={i === stepIndex ? 'step' : undefined}>
            <div className={`h-1.5 rounded-full mb-2 transition-colors ${i <= stepIndex ? 'bg-leaf-600' : 'bg-gray-200'}`} />
            <span className={`flex items-center gap-1.5 text-sm ${i === stepIndex ? 'text-ink font-semibold' : i < stepIndex ? 'text-leaf-700' : 'text-gray-500'}`}>
              {i < stepIndex && <Check className="w-3.5 h-3.5" />}
              {i + 1}. {s.label}
            </span>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* Form */}
        <div className="md:col-span-2">
          {/* ETAPA: Endereço */}
          {step === 'address' && (
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-200/70">
              <div className="flex items-center gap-2 mb-5">
                <MapPin className="w-5 h-5 text-leaf-700" />
                <h2 className="font-bold text-ink text-xl">Endereço de entrega</h2>
              </div>

              {user.addresses[0] && (
                <div className="border-2 border-leaf-700 rounded-xl p-4 mb-5 bg-leaf-50">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-leaf-700 bg-leaf-200 px-2 py-0.5 rounded-full">
                      {user.addresses[0].label}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-leaf-700 font-medium">
                      <Check className="w-3 h-3" /> Padrão
                    </span>
                  </div>
                  <p className="text-sm text-gray-700">
                    {user.addresses[0].street}, {user.addresses[0].number}
                    {user.addresses[0].complement ? `, ${user.addresses[0].complement}` : ''}
                  </p>
                  <p className="text-sm text-gray-500">
                    {user.addresses[0].neighborhood} - {user.addresses[0].city}/{user.addresses[0].state}
                  </p>
                  <p className="text-sm text-gray-500">CEP: {user.addresses[0].zipCode}</p>
                </div>
              )}

              <p className="text-sm font-semibold text-gray-700 mb-3">Ou entregar em outro endereço</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-1.5">CEP</span>
                  <input
                    value={form.zipCode}
                    onChange={e => setForm(f => ({ ...f, zipCode: e.target.value }))}
                    inputMode="numeric" autoComplete="postal-code" placeholder="00000-000"
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-1.5">Número</span>
                  <input
                    value={form.number}
                    onChange={e => setForm(f => ({ ...f, number: e.target.value }))}
                    placeholder="123"
                    className={inputCls}
                  />
                </label>
                <label className="block col-span-2">
                  <span className="block text-sm font-medium text-gray-700 mb-1.5">Rua</span>
                  <input
                    value={form.street}
                    onChange={e => setForm(f => ({ ...f, street: e.target.value }))}
                    autoComplete="address-line1" placeholder="Rua das Flores"
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-1.5">Bairro</span>
                  <input
                    value={form.neighborhood}
                    onChange={e => setForm(f => ({ ...f, neighborhood: e.target.value }))}
                    placeholder="Centro"
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-1.5">Cidade</span>
                  <input
                    value={form.city}
                    onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                    autoComplete="address-level2" placeholder="Vila Aurora"
                    className={inputCls}
                  />
                </label>
              </div>

              <button
                onClick={() => setStep('delivery')}
                className="w-full mt-6 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold py-3.5 rounded-xl transition-colors"
              >
                Continuar para a entrega
              </button>
            </div>
          )}

          {/* ETAPA: Entrega */}
          {step === 'delivery' && (
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-200/70">
              <div className="flex items-center gap-2 mb-5">
                <Clock className="w-5 h-5 text-leaf-700" />
                <h2 className="font-bold text-ink text-xl">Escolha o horário de entrega</h2>
              </div>
              <div className="space-y-2">
                {DELIVERY_SLOTS.map(slot => (
                  <label
                    key={slot.id}
                    className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                      selectedSlot === slot.id
                        ? 'border-leaf-700 bg-leaf-50'
                        : 'border-gray-200 hover:border-leaf-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="slot"
                        value={slot.id}
                        checked={selectedSlot === slot.id}
                        onChange={() => setSelectedSlot(slot.id)}
                        className="accent-leaf-600"
                      />
                      <div>
                        <p className="font-medium text-gray-800 text-sm">{slot.label}</p>
                        <p className="text-xs text-gray-500">{slot.time}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-bold ${slot.fee === 0 ? 'text-leaf-700' : 'text-gray-700'}`}>
                      {slot.fee === 0 ? 'Grátis' : formatCurrency(slot.fee)}
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setStep('address')}
                  className="sm:flex-none sm:px-6 flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Voltar
                </button>
                <button
                  onClick={() => setStep('payment')}
                  disabled={!selectedSlot}
                  className="flex-1 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50"
                >
                  Continuar para o pagamento
                </button>
              </div>
            </div>
          )}

          {/* ETAPA: Pagamento */}
          {step === 'payment' && (
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-200/70">
              <div className="flex items-center gap-2 mb-5">
                <CreditCard className="w-5 h-5 text-leaf-700" />
                <h2 className="font-bold text-ink text-xl">Forma de pagamento</h2>
              </div>
              <div className="space-y-2 mb-5">
                {PAYMENT_METHODS.map(method => (
                  <label
                    key={method.id}
                    className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                      selectedPayment === method.id
                        ? 'border-leaf-700 bg-leaf-50'
                        : 'border-gray-200 hover:border-leaf-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        value={method.id}
                        checked={selectedPayment === method.id}
                        onChange={() => setSelectedPayment(method.id)}
                        className="accent-leaf-600"
                      />
                      <span className="flex items-center justify-center">{method.icon}</span>
                      <span className="font-medium text-gray-800 text-sm">{method.label}</span>
                    </div>
                    {method.discount > 0 && (
                      <span className="text-xs bg-yolk-300 text-leaf-900 font-bold px-2 py-1 rounded-md">
                        {method.discount}% de desconto
                      </span>
                    )}
                  </label>
                ))}
              </div>

              {selectedPayment === 'credit' && (
                <div className="bg-gray-50 rounded-xl p-4 mb-4 space-y-3">
                  <p className="text-sm font-medium text-gray-700">Dados do cartão</p>
                  <input aria-label="Nome impresso no cartão" autoComplete="cc-name" placeholder="Nome impresso no cartão" className={inputCls} />
                  <input aria-label="Número do cartão" autoComplete="cc-number" inputMode="numeric" placeholder="Número do cartão" className={inputCls} />
                  <div className="grid grid-cols-2 gap-3">
                    <input aria-label="Validade" autoComplete="cc-exp" placeholder="MM/AA" className={inputCls} />
                    <input aria-label="Código de segurança" autoComplete="cc-csc" inputMode="numeric" placeholder="CVV" className={inputCls} />
                  </div>
                  <select aria-label="Parcelamento" className={inputCls}>
                    <option>1x de {formatCurrency(total)} sem juros</option>
                    <option>2x de {formatCurrency(total / 2)} sem juros</option>
                    <option>3x de {formatCurrency(total / 3)} sem juros</option>
                  </select>
                </div>
              )}

              {selectedPayment === 'pix' && (
                <div className="bg-leaf-50 rounded-xl p-4 mb-4 text-center">
                  <p className="flex items-center justify-center gap-1.5 text-sm text-leaf-800 font-medium mb-1">
                    <Zap className="w-4 h-4" /> 5% de desconto pagando com Pix
                  </p>
                  <p className="text-xs text-leaf-700">
                    Economia de {formatCurrency(subtotal * 0.05)}
                  </p>
                </div>
              )}

              {placeError && (
                <div className="flex items-center gap-2 bg-tomato-50 border border-tomato-200 text-tomato-700 text-sm rounded-xl px-4 py-3 mb-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {placeError}
                </div>
              )}
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setStep('delivery')}
                  className="sm:flex-none sm:px-6 flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Voltar
                </button>
                <button
                  onClick={placeOrder}
                  disabled={!selectedPayment || placing}
                  className="flex-1 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {placing && <Loader2 className="w-4 h-4 animate-spin" />}
                  {placing ? 'Enviando pedido…' : `Confirmar pedido de ${formatCurrency(total)}`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Resumo do pedido */}
        <div>
          <div className="bg-white rounded-3xl p-5 border border-gray-200/70 md:sticky md:top-32">
            <h2 className="text-lg font-bold text-ink mb-4">Resumo do pedido</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto mb-4">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center gap-2">
                  <div className="relative w-10 h-10 bg-gray-100 rounded-lg flex-shrink-0">
                    <Image src={product.image} alt="" fill sizes="40px" className="object-contain p-1 mix-blend-multiply" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-700 truncate">{product.name}</p>
                    <p className="text-xs text-gray-500">{quantity} × {formatCurrency(product.price)}</p>
                  </div>
                  <span className="text-xs font-bold text-gray-700">{formatCurrency(product.price * quantity)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 pt-3 space-y-1.5 tabular-nums">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {selectedSlot && (
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Entrega</span>
                  <span className={deliveryFee === 0 ? 'text-leaf-700' : ''}>
                    {deliveryFee === 0 ? 'Grátis' : formatCurrency(deliveryFee)}
                  </span>
                </div>
              )}
              {selectedPayment === 'pix' && (
                <div className="flex justify-between text-sm text-leaf-700">
                  <span>Desconto PIX (5%)</span>
                  <span>-{formatCurrency(pixValue)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline font-display font-bold text-ink pt-3 border-t border-gray-100">
                <span>Total</span>
                <span className="text-2xl">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
