// Utilitários de formulário do checkout, da conta e do login (validação no cliente
// espelhando as regras do backend; o servidor continua sendo quem decide).
import { useSyncExternalStore } from 'react'
import type { Address } from '@/types'
import { STATES } from '@/lib/shop'

export const inputCls =
  'w-full h-11 bg-white border border-gray-300 rounded-xl px-3.5 text-[15px] text-ink placeholder:text-gray-400 focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100 transition-shadow aria-[invalid=true]:border-tomato-500 disabled:bg-gray-50 disabled:text-gray-500'
export const labelCls = 'block text-sm font-medium text-gray-700 mb-1.5'
export const fieldErrorCls = 'mt-1.5 text-xs font-medium text-tomato-700'
export const alertCls = 'text-sm text-tomato-700 bg-tomato-50 border border-tomato-100 rounded-xl px-3.5 py-2.5'
export const primaryBtnCls =
  'inline-flex items-center justify-center gap-2 h-12 px-6 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100 disabled:opacity-60 disabled:cursor-not-allowed'
export const secondaryBtnCls =
  'inline-flex items-center justify-center gap-2 h-11 px-5 border border-gray-300 bg-white hover:border-leaf-600 hover:text-leaf-800 text-gray-700 font-medium rounded-xl transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100 disabled:opacity-60'

export type FieldErrors = Record<string, string>

// true só no navegador, depois da hidratação (evita divergência com o HTML do servidor
// quando o dado vem do localStorage), sem setState dentro de effect.
const noopSubscribe = () => () => {}
export function useMounted(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false)
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email.trim())
}

export const PASSWORD_RULES: { key: string; label: string; test: (p: string) => boolean }[] = [
  { key: 'len', label: 'No mínimo 8 caracteres', test: p => p.length >= 8 },
  { key: 'upper', label: 'Uma letra maiúscula (A–Z)', test: p => /[A-Z]/.test(p) },
  { key: 'lower', label: 'Uma letra minúscula (a–z)', test: p => /[a-z]/.test(p) },
  { key: 'number', label: 'Um número (0–9)', test: p => /[0-9]/.test(p) },
  { key: 'special', label: 'Um caractere especial (!@#$…)', test: p => /[^A-Za-z0-9]/.test(p) },
]

export function isStrongPassword(p: string): boolean {
  return p.length <= 128 && PASSWORD_RULES.every(r => r.test(p))
}

// (XX) XXXX-XXXX ou (XX) XXXXX-XXXX enquanto a pessoa digita.
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 2) return digits
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

export function isValidPhone(value: string): boolean {
  return /^\d{10,11}$/.test(value.replace(/\D/g, ''))
}

export function formatZip(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8)
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
}

// "1.234,56", "50", "50,5" -> número; vazio ou inválido -> null.
export function parseMoney(value: string): number | null {
  const raw = value.replace(/[^\d,.]/g, '')
  // Sem vírgula e com um único ponto seguido de 1–2 dígitos ("100.50"): ponto é decimal.
  const normalized = !raw.includes(',') && /^\d+\.\d{1,2}$/.test(raw)
    ? raw
    : raw.replace(/\./g, '').replace(',', '.')
  if (!normalized || (normalized.match(/\./g)?.length ?? 0) > 1) return null
  const n = Number(normalized)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null
}

export type AddressValues = Omit<Address, 'id' | 'isDefault' | 'complement'> & { complement: string }

export const emptyAddress: AddressValues = {
  label: 'Casa', street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zipCode: '',
}

export function addressToValues(a: Omit<Address, 'id' | 'isDefault'>): AddressValues {
  return {
    label: a.label, street: a.street, number: a.number, complement: a.complement ?? '',
    neighborhood: a.neighborhood, city: a.city, state: a.state, zipCode: a.zipCode,
  }
}

// Mesmos limites de backend/src/domain/address.ts.
export function validateAddress(v: AddressValues): FieldErrors {
  const e: FieldErrors = {}
  const len = (s: string) => s.trim().length
  if (len(v.label) < 1) e.label = 'Dê um nome ao endereço, como Casa ou Trabalho'
  else if (len(v.label) > 30) e.label = 'Use até 30 caracteres'
  if (!/^\d{8}$/.test(v.zipCode.replace(/\D/g, ''))) e.zipCode = 'Informe os 8 números do CEP'
  if (len(v.street) < 2) e.street = 'Informe a rua'
  else if (len(v.street) > 120) e.street = 'Use até 120 caracteres'
  if (len(v.number) < 1) e.number = 'Informe o número (ou s/n)'
  else if (len(v.number) > 10) e.number = 'Use até 10 caracteres'
  if (len(v.complement) > 60) e.complement = 'Use até 60 caracteres'
  if (len(v.neighborhood) < 2) e.neighborhood = 'Informe o bairro'
  else if (len(v.neighborhood) > 80) e.neighborhood = 'Use até 80 caracteres'
  if (len(v.city) < 2) e.city = 'Informe a cidade'
  else if (len(v.city) > 80) e.city = 'Use até 80 caracteres'
  if (!STATES.includes(v.state)) e.state = 'Escolha o estado'
  return e
}

export function valuesToAddress(v: AddressValues): Omit<Address, 'id' | 'isDefault'> {
  return {
    label: v.label.trim() || 'Casa',
    street: v.street.trim(),
    number: v.number.trim(),
    complement: v.complement.trim() || null,
    neighborhood: v.neighborhood.trim(),
    city: v.city.trim(),
    state: v.state,
    zipCode: formatZip(v.zipCode),
  }
}

// O backend devolve erros do endereço do pedido como "address.street"; tira o prefixo.
export function pickFields(fields: Record<string, string>, prefix: string): FieldErrors {
  const out: FieldErrors = {}
  for (const [key, msg] of Object.entries(fields)) {
    if (key.startsWith(prefix)) out[key.slice(prefix.length)] = msg
  }
  return out
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
