'use client'
import { STATES } from '@/lib/shop'
import { formatZip, type AddressValues, type FieldErrors } from '@/lib/checkout-forms'
import { Field, SelectField } from '@/components/account/Field'

const STATE_OPTIONS = STATES.map(s => ({ value: s, label: s }))

// Campos de endereço usados no checkout e em "Minha conta". O CEP é digitado à mão
// (a loja não consulta serviços externos).
export function AddressFields({ values, errors, onChange, showLabel = true }: {
  values: AddressValues
  errors: FieldErrors
  onChange: (values: AddressValues) => void
  showLabel?: boolean
}) {
  const set = (key: keyof AddressValues) => (value: string) => onChange({ ...values, [key]: value })
  return (
    <div className="grid grid-cols-6 gap-4">
      {showLabel && (
        <Field className="col-span-6 sm:col-span-3" label="Nome do endereço" value={values.label}
          onValueChange={set('label')} error={errors.label} maxLength={30} placeholder="Casa, Trabalho…" />
      )}
      <Field className="col-span-6 sm:col-span-3" label="CEP" value={values.zipCode}
        onValueChange={v => onChange({ ...values, zipCode: formatZip(v) })} error={errors.zipCode}
        inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" maxLength={9} />
      <Field className="col-span-6 sm:col-span-4" label="Rua" value={values.street}
        onValueChange={set('street')} error={errors.street} autoComplete="address-line1" maxLength={120} />
      <Field className="col-span-3 sm:col-span-2" label="Número" value={values.number}
        onValueChange={set('number')} error={errors.number} maxLength={10} />
      <Field className="col-span-3 sm:col-span-3" label="Complemento (opcional)" value={values.complement}
        onValueChange={set('complement')} error={errors.complement} autoComplete="address-line2" maxLength={60}
        placeholder="Apto, bloco…" />
      <Field className="col-span-6 sm:col-span-3" label="Bairro" value={values.neighborhood}
        onValueChange={set('neighborhood')} error={errors.neighborhood} maxLength={80} />
      <Field className="col-span-4 sm:col-span-4" label="Cidade" value={values.city}
        onValueChange={set('city')} error={errors.city} autoComplete="address-level2" maxLength={80} />
      <SelectField className="col-span-2 sm:col-span-2" label="Estado" value={values.state}
        onValueChange={set('state')} options={STATE_OPTIONS} placeholder="UF" error={errors.state}
        autoComplete="address-level1" />
    </div>
  )
}

export function AddressText({ address }: {
  address: { street: string; number: string; complement?: string | null; neighborhood: string; city: string; state: string; zipCode: string }
}) {
  return (
    <>
      <span className="block">{address.street}, {address.number}{address.complement ? `, ${address.complement}` : ''}</span>
      <span className="block text-gray-500">{address.neighborhood}, {address.city}/{address.state}, CEP {address.zipCode}</span>
    </>
  )
}
