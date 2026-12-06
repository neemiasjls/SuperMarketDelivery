'use client'
import { useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { User } from '@/types'
import { api, ApiError } from '@/lib/api'
import { cn } from '@/lib/utils'
import { alertCls, formatPhone, isValidPhone, primaryBtnCls, type FieldErrors } from '@/lib/checkout-forms'
import { useAuthStore } from '@/store/authStore'
import { Field } from '@/components/account/Field'

export function ProfileForm({ user }: { user: User }) {
  const setUser = useAuthStore(s => s.setUser)
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(formatPhone(user.phone))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)

  const changed = name.trim() !== user.name || phone.replace(/\D/g, '') !== user.phone.replace(/\D/g, '')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (lock.current) return
    setSaved(false)
    setError('')
    const local: FieldErrors = {}
    if (name.trim().length < 3) local.name = 'Informe seu nome completo'
    else if (name.trim().length > 100) local.name = 'Use até 100 caracteres'
    if (!isValidPhone(phone)) local.phone = 'Telefone inválido. Inclua o DDD'
    setErrors(local)
    if (Object.keys(local).length) return

    lock.current = true
    setBusy(true)
    try {
      const { user: updated } = await api.auth.updateProfile({ name: name.trim(), phone: phone.replace(/\D/g, '') })
      setUser(updated)
      setSaved(true)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields)
        setError(err.message)
      } else {
        setError('Não foi possível salvar. Tente de novo.')
      }
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="perfil-titulo" className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/70">
      <h2 id="perfil-titulo" className="text-lg font-bold text-ink mb-4">Seus dados</h2>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field className="sm:col-span-2" label="Nome completo" value={name}
          onValueChange={v => { setName(v); setSaved(false) }} error={errors.name} autoComplete="name" maxLength={100} />
        <Field label="E-mail" value={user.email} onValueChange={() => {}} disabled
          hint="Para trocar o e-mail, fale com a loja." />
        <Field label="Telefone ou WhatsApp" type="tel" value={phone}
          onValueChange={v => { setPhone(formatPhone(v)); setSaved(false) }} error={errors.phone} autoComplete="tel" />
        {error && <p role="alert" className={cn(alertCls, 'sm:col-span-2')}>{error}</p>}
        <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy || !changed} className={primaryBtnCls}>
            {busy && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
            Salvar dados
          </button>
          <p role="status" className="text-sm text-leaf-700">{saved ? 'Dados salvos.' : ''}</p>
        </div>
      </form>
    </section>
  )
}
