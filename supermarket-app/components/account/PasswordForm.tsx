'use client'
import { useRef, useState } from 'react'
import { Check, Circle, Loader2 } from 'lucide-react'
import { api, ApiError } from '@/lib/api'
import { cn } from '@/lib/utils'
import { PASSWORD_RULES, alertCls, isStrongPassword, primaryBtnCls, type FieldErrors } from '@/lib/checkout-forms'
import { Field } from '@/components/account/Field'

export function PasswordForm() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (lock.current) return
    setDone(false)
    setError('')
    const local: FieldErrors = {}
    if (!current) local.currentPassword = 'Informe a senha atual'
    if (!isStrongPassword(next)) local.newPassword = 'A nova senha não cumpre todos os requisitos'
    else if (next === current) local.newPassword = 'Use uma senha diferente da atual'
    if (confirm !== next) local.confirm = 'As senhas não são iguais'
    setErrors(local)
    if (Object.keys(local).length) return

    lock.current = true
    setBusy(true)
    try {
      await api.auth.changePassword({ currentPassword: current, newPassword: next })
      setCurrent('')
      setNext('')
      setConfirm('')
      setDone(true)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields)
        setError(err.message)
      } else {
        setError('Não foi possível trocar a senha. Tente de novo.')
      }
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="senha-titulo" className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/70">
      <h2 id="senha-titulo" className="text-lg font-bold text-ink mb-1">Trocar senha</h2>
      <p className="text-sm text-gray-500 mb-4">
        Ao trocar a senha, a sua conta é desconectada dos outros aparelhos. Neste aqui você continua conectado.
      </p>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field className="sm:col-span-2" label="Senha atual" type="password" value={current}
          onValueChange={setCurrent} error={errors.currentPassword} autoComplete="current-password" maxLength={128} />
        <div>
          <Field label="Nova senha" type="password" value={next} onValueChange={setNext}
            error={errors.newPassword} autoComplete="new-password" maxLength={128} aria-describedby="nova-senha-regras" />
          <ul id="nova-senha-regras" className="mt-2 grid gap-1" aria-label="Requisitos da senha">
            {PASSWORD_RULES.map(rule => {
              const ok = rule.test(next)
              return (
                <li key={rule.key} className={cn('flex items-center gap-2 text-xs', ok ? 'text-leaf-700' : 'text-gray-500')}>
                  {ok ? <Check className="w-3.5 h-3.5" aria-hidden /> : <Circle className="w-3.5 h-3.5" aria-hidden />}
                  {rule.label}
                </li>
              )
            })}
          </ul>
        </div>
        <Field label="Confirme a nova senha" type="password" value={confirm} onValueChange={setConfirm}
          error={errors.confirm} autoComplete="new-password" maxLength={128} />
        {error && <p role="alert" className={cn(alertCls, 'sm:col-span-2')}>{error}</p>}
        <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className={primaryBtnCls}>
            {busy && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
            Trocar senha
          </button>
          <p role="status" className="text-sm text-leaf-700">
            {done ? 'Senha trocada. Os outros aparelhos foram desconectados.' : ''}
          </p>
        </div>
      </form>
    </section>
  )
}
