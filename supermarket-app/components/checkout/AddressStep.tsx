'use client'
import { Loader2, MapPin, Plus } from 'lucide-react'
import type { Address } from '@/types'
import { cn } from '@/lib/utils'
import { alertCls, primaryBtnCls, type AddressValues, type FieldErrors } from '@/lib/checkout-forms'
import { AddressFields, AddressText } from '@/components/account/AddressFields'

export const NEW_ADDRESS = 'novo'
const MAX_ADDRESSES = 10

export function AddressStep({
  addresses, selected, onSelect, values, errors, onChange, save, onSaveChange, busy, error, onContinue,
}: {
  addresses: Address[]
  selected: string
  onSelect: (id: string) => void
  values: AddressValues
  errors: FieldErrors
  onChange: (values: AddressValues) => void
  save: boolean
  onSaveChange: (save: boolean) => void
  busy: boolean
  error: string
  onContinue: () => void
}) {
  const isNew = selected === NEW_ADDRESS
  const canSave = addresses.length < MAX_ADDRESSES

  return (
    <section aria-labelledby="etapa-endereco" className="bg-white rounded-3xl border border-gray-200/70 p-5 sm:p-6">
      <h2 id="etapa-endereco" className="text-xl font-bold text-ink mb-1">Onde vamos entregar?</h2>
      <p className="text-sm text-gray-500 mb-5">Escolha um endereço salvo ou informe um novo.</p>

      <fieldset>
        <legend className="sr-only">Endereço de entrega</legend>
        <div className="grid gap-3">
          {addresses.map(addr => (
            <label key={addr.id}
              className={cn(
                'flex gap-3 p-4 rounded-2xl border cursor-pointer transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-leaf-100',
                selected === addr.id ? 'border-leaf-600 bg-leaf-50/60' : 'border-gray-200 hover:border-gray-300',
              )}>
              <input type="radio" name="endereco" value={addr.id} checked={selected === addr.id}
                onChange={() => onSelect(addr.id)} className="mt-1 w-4 h-4 accent-leaf-700" />
              <span className="text-sm text-ink">
                <span className="flex items-center gap-2 font-semibold mb-0.5">
                  {addr.label}
                  {addr.isDefault && <span className="text-xs font-medium text-leaf-800 bg-leaf-100 px-2 py-0.5 rounded-full">Padrão</span>}
                </span>
                <AddressText address={addr} />
              </span>
            </label>
          ))}
          <label className={cn(
            'flex items-center gap-3 p-4 rounded-2xl border cursor-pointer transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-leaf-100',
            isNew ? 'border-leaf-600 bg-leaf-50/60' : 'border-dashed border-gray-300 hover:border-gray-400',
          )}>
            <input type="radio" name="endereco" value={NEW_ADDRESS} checked={isNew}
              onChange={() => onSelect(NEW_ADDRESS)} className="w-4 h-4 accent-leaf-700" />
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              {addresses.length ? <Plus className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
              {addresses.length ? 'Entregar em outro endereço' : 'Informar o endereço de entrega'}
            </span>
          </label>
        </div>
      </fieldset>

      {isNew && (
        <div className="mt-5">
          <AddressFields values={values} errors={errors} onChange={onChange} showLabel={save && canSave} />
          {canSave ? (
            <label className="mt-4 flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer min-h-8">
              <input type="checkbox" checked={save} onChange={e => onSaveChange(e.target.checked)}
                className="w-4 h-4 accent-leaf-700" />
              Salvar este endereço na minha conta
            </label>
          ) : (
            <p className="mt-4 text-xs text-gray-500">Você já tem {MAX_ADDRESSES} endereços salvos; este será usado só neste pedido.</p>
          )}
        </div>
      )}

      {error && <p role="alert" className={cn(alertCls, 'mt-5')}>{error}</p>}

      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onContinue} disabled={busy} className={primaryBtnCls}>
          {busy && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
          {busy ? 'Salvando endereço…' : 'Continuar para a entrega'}
        </button>
      </div>
    </section>
  )
}
