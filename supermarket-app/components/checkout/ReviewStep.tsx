'use client'
import { useId } from 'react'
import { Loader2 } from 'lucide-react'
import type { Address, PaymentMethod } from '@/types'
import { cn, formatCurrency } from '@/lib/utils'
import { PAYMENT_LABELS } from '@/lib/shop'
import { alertCls, fieldErrorCls, labelCls, primaryBtnCls, secondaryBtnCls } from '@/lib/checkout-forms'
import { AddressText } from '@/components/account/AddressFields'
import type { CheckoutStep } from '@/components/checkout/CheckoutSteps'

export const MAX_NOTES = 300

export function ReviewStep({
  address, deliveryLabel, method, changeFor, total, notes, onNotes, notesError,
  error, submitting, disabled, onEdit, onBack, onSubmit,
}: {
  address: Omit<Address, 'id' | 'isDefault'>
  deliveryLabel: string
  method: PaymentMethod
  changeFor: number | null
  total: number
  notes: string
  onNotes: (v: string) => void
  notesError?: string
  error: string
  submitting: boolean
  // Ex.: ainda conferindo preços com a loja.
  disabled: boolean
  onEdit: (step: CheckoutStep) => void
  onBack: () => void
  onSubmit: () => void
}) {
  const notesId = useId()
  return (
    <section aria-labelledby="etapa-revisao" className="bg-white rounded-3xl border border-gray-200/70 p-5 sm:p-6">
      <h2 id="etapa-revisao" className="text-xl font-bold text-ink mb-1">Confira e confirme</h2>
      <p className="text-sm text-gray-500 mb-5">Revise os dados antes de enviar o pedido.</p>

      <div className="divide-y divide-gray-100 border border-gray-200/70 rounded-2xl">
        <ReviewRow title="Entregar em" onEdit={() => onEdit('address')} editLabel="Alterar endereço">
          <span className="font-semibold block">{address.label}</span>
          <AddressText address={address} />
        </ReviewRow>
        <ReviewRow title="Entrega" onEdit={() => onEdit('delivery')} editLabel="Alterar horário">
          {deliveryLabel}
        </ReviewRow>
        <ReviewRow title="Pagamento" onEdit={() => onEdit('payment')} editLabel="Alterar pagamento">
          {PAYMENT_LABELS[method] ?? method}
          {method === 'cash' && (
            <span className="block text-gray-500">
              {changeFor ? `Troco para ${formatCurrency(changeFor)}` : 'Sem troco'}
            </span>
          )}
          {method === 'pix' && (
            <span className="block text-gray-500">O código Pix aparece na próxima tela, com 30 minutos para pagar.</span>
          )}
        </ReviewRow>
      </div>

      <div className="mt-5">
        <label htmlFor={notesId} className={labelCls}>Observações para a entrega (opcional)</label>
        <textarea id={notesId} value={notes} onChange={e => onNotes(e.target.value.slice(0, MAX_NOTES))}
          rows={3} maxLength={MAX_NOTES} placeholder="Ex.: interfone com defeito, ligar ao chegar."
          aria-invalid={notesError ? true : undefined}
          aria-describedby={`${notesId}-contador${notesError ? ` ${notesId}-erro` : ''}`}
          className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-[15px] text-ink placeholder:text-gray-400 focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100 resize-y" />
        <p id={`${notesId}-contador`} className="mt-1 text-xs text-gray-500 text-right tabular-nums">{notes.length}/{MAX_NOTES}</p>
        {notesError && <p id={`${notesId}-erro`} className={fieldErrorCls}>{notesError}</p>}
      </div>

      {error && <p role="alert" className={cn(alertCls, 'mt-4')}>{error}</p>}

      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
        <button type="button" onClick={onBack} disabled={submitting} className={secondaryBtnCls}>Voltar ao pagamento</button>
        <button type="button" onClick={onSubmit} disabled={submitting || disabled} className={cn(primaryBtnCls, 'tabular-nums')}>
          {submitting && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
          {submitting ? 'Enviando pedido…' : `Confirmar pedido de ${formatCurrency(total)}`}
        </button>
      </div>
    </section>
  )
}

function ReviewRow({ title, children, onEdit, editLabel }: {
  title: string
  children: React.ReactNode
  onEdit: () => void
  editLabel: string
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-4">
      <div className="text-sm text-ink">
        <h3 className="text-xs font-medium text-gray-500 mb-1 font-sans">{title}</h3>
        <div>{children}</div>
      </div>
      <button type="button" onClick={onEdit}
        className="flex-shrink-0 h-8 px-2 rounded-lg text-sm font-semibold text-leaf-700 hover:bg-leaf-50 focus:outline-none focus:ring-4 focus:ring-leaf-100">
        {editLabel}
      </button>
    </div>
  )
}
