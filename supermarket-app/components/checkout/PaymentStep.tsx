'use client'
import { Banknote, CreditCard, QrCode, Ticket } from 'lucide-react'
import type { PaymentMethod } from '@/types'
import { cn, formatCurrency } from '@/lib/utils'
import { PIX_DISCOUNT_PERCENT } from '@/lib/shop'
import { alertCls, primaryBtnCls, secondaryBtnCls } from '@/lib/checkout-forms'
import { Field } from '@/components/account/Field'

const METHODS: { id: PaymentMethod; label: string; description: string; icon: React.ReactNode }[] = [
  {
    id: 'pix', label: 'Pix', icon: <QrCode className="w-5 h-5" />,
    description: `${PIX_DISCOUNT_PERCENT}% de desconto nos produtos. Você paga logo depois de confirmar.`,
  },
  {
    id: 'card_delivery', label: 'Cartão na entrega', icon: <CreditCard className="w-5 h-5" />,
    description: 'Crédito ou débito na maquininha do entregador.',
  },
  {
    id: 'cash', label: 'Dinheiro na entrega', icon: <Banknote className="w-5 h-5" />,
    description: 'Se precisar de troco, avise para quanto.',
  },
  {
    id: 'voucher', label: 'Vale-alimentação na entrega', icon: <Ticket className="w-5 h-5" />,
    description: 'Cartão de vale-alimentação ou refeição na maquininha.',
  },
]

export function PaymentStep({
  method, onMethod, changeFor, onChangeFor, changeError, cashTotal, error, onBack, onContinue,
}: {
  method: PaymentMethod | null
  onMethod: (m: PaymentMethod) => void
  changeFor: string
  onChangeFor: (v: string) => void
  changeError?: string
  cashTotal: number
  error: string
  onBack: () => void
  onContinue: () => void
}) {
  return (
    <section aria-labelledby="etapa-pagamento" className="bg-white rounded-3xl border border-gray-200/70 p-5 sm:p-6">
      <h2 id="etapa-pagamento" className="text-xl font-bold text-ink mb-1">Como você vai pagar?</h2>
      <p className="text-sm text-gray-500 mb-5">O site não pede dados de cartão: pagamentos com cartão são feitos na entrega.</p>

      <fieldset>
        <legend className="sr-only">Forma de pagamento</legend>
        <div className="grid gap-3">
          {METHODS.map(m => {
            const checked = method === m.id
            return (
              <div key={m.id}
                className={cn(
                  'rounded-2xl border transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-leaf-100',
                  checked ? 'border-leaf-600 bg-leaf-50/60' : 'border-gray-200 hover:border-gray-300',
                )}>
                <label className="flex items-center gap-3 p-4 cursor-pointer">
                  <input type="radio" name="pagamento" value={m.id} checked={checked}
                    onChange={() => onMethod(m.id)} className="w-4 h-4 accent-leaf-700" />
                  <span className={cn('grid place-items-center w-10 h-10 rounded-xl', checked ? 'bg-leaf-700 text-white' : 'bg-gray-100 text-leaf-800')}>
                    {m.icon}
                  </span>
                  <span className="text-sm">
                    <span className="block font-semibold text-ink">{m.label}</span>
                    <span className="block text-gray-500">{m.description}</span>
                  </span>
                </label>
                {checked && m.id === 'cash' && (
                  <div className="px-4 pb-4 sm:pl-[4.25rem]">
                    <Field label="Troco para quanto? (opcional)" value={changeFor} onValueChange={onChangeFor}
                      inputMode="decimal" placeholder="Ex.: 100,00" error={changeError} className="max-w-xs"
                      hint={`Deixe em branco se não precisar de troco. Total estimado: ${formatCurrency(cashTotal)}.`} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </fieldset>

      {error && <p role="alert" className={cn(alertCls, 'mt-5')}>{error}</p>}

      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
        <button type="button" onClick={onBack} className={secondaryBtnCls}>Voltar à entrega</button>
        <button type="button" onClick={onContinue} className={primaryBtnCls}>Revisar pedido</button>
      </div>
    </section>
  )
}
