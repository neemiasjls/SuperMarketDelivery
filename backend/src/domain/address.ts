import { z } from 'zod'
import { text, optionalText } from '../lib/http'

export const STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const

// Campos de endereço, usados no cadastro de endereços e no snapshot do pedido.
export const addressFields = {
  label: text(30).default('Casa'),
  street: text(120, 2),
  number: text(10),
  complement: optionalText(60),
  neighborhood: text(80, 2),
  city: text(80, 2),
  state: z.string().transform(v => v.trim().toUpperCase()).pipe(z.enum(STATES, 'Estado inválido')),
  zipCode: z
    .string()
    .max(20)
    .transform(v => v.replace(/\D/g, ''))
    .pipe(z.string().regex(/^\d{8}$/, 'CEP inválido'))
    .transform(v => `${v.slice(0, 5)}-${v.slice(5)}`),
}

export const addressSchema = z.object(addressFields)
