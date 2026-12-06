'use client'
import { useState, useEffect, useRef } from 'react'
import { X, Eye, EyeOff, Loader2, Check, Circle } from 'lucide-react'
import { useAuthStore, type AuthResult } from '@/store/authStore'
import { Logo } from '@/components/ui/Logo'
import {
  PASSWORD_RULES, isStrongPassword, isValidEmail, isValidPhone, formatPhone,
  alertCls, fieldErrorCls, type FieldErrors,
} from '@/lib/checkout-forms'

const inputCls = 'w-full h-12 bg-white border border-gray-300 rounded-xl px-3.5 text-[15px] text-ink placeholder:text-gray-400 focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100 transition-shadow aria-[invalid=true]:border-tomato-500'
const labelCls = 'block text-sm font-medium text-gray-700 mb-1.5'

export function AuthModals() {
  const { isLoginOpen, isRegisterOpen, closeLogin, closeRegister, login, register, openRegister, openLogin } = useAuthStore()
  return (
    <>
      {isLoginOpen && <LoginModal onClose={closeLogin} onRegister={openRegister} onLogin={login} />}
      {isRegisterOpen && <RegisterModal onClose={closeRegister} onLogin={openLogin} onRegister={register} />}
    </>
  )
}

function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul id="password-rules" className="mt-2 grid grid-cols-1 gap-1" aria-label="Requisitos da senha">
      {PASSWORD_RULES.map(rule => {
        const ok = rule.test(password)
        return (
          <li key={rule.key} className={`flex items-center gap-2 text-xs transition-colors ${ok ? 'text-leaf-700' : 'text-gray-500'}`}>
            {ok
              ? <Check className="w-3.5 h-3.5 flex-shrink-0" />
              : <Circle className="w-3.5 h-3.5 flex-shrink-0" />}
            <span>{rule.label}</span>
          </li>
        )
      })}
    </ul>
  )
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return <p id={id} className={fieldErrorCls}>{message}</p>
}

function PasswordInput({ id, value, onChange, autoComplete, placeholder, error, describedBy }: {
  id: string
  value: string
  onChange: (v: string) => void
  autoComplete: string
  placeholder: string
  error?: string
  describedBy?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)}
        autoComplete={autoComplete} placeholder={placeholder} maxLength={128}
        aria-invalid={error ? true : undefined}
        aria-describedby={[error ? `${id}-erro` : '', describedBy ?? ''].join(' ').trim() || undefined}
        className={`${inputCls} pr-11`} />
      <button type="button" onClick={() => setShow(v => !v)}
        aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-gray-500 hover:text-ink hover:bg-gray-100 transition-colors">
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  )
}

function LoginModal({ onClose, onRegister, onLogin }: {
  onClose: () => void
  onRegister: () => void
  onLogin: (email: string, password: string) => Promise<AuthResult>
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState<FieldErrors>({})
  const sending = useRef(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (sending.current) return
    const local: FieldErrors = {}
    if (!email.trim()) local.email = 'Informe seu e-mail'
    else if (!isValidEmail(email)) local.email = 'Digite um e-mail válido'
    if (!password) local.password = 'Informe sua senha'
    setFields(local)
    setError('')
    if (Object.keys(local).length) return

    sending.current = true
    setLoading(true)
    const result = await onLogin(email.trim(), password)
    sending.current = false
    setLoading(false)
    if (!result.ok) {
      // A mensagem vem pronta do servidor: credenciais erradas, conta bloqueada por
      // tentativas, limite de requisições (429) ou falta de conexão.
      setError(result.error)
      setFields(result.fields)
    }
  }

  return (
    <ModalWrapper onClose={onClose}>
      <BrandMark />
      <h2 id="auth-title" className="text-2xl font-bold text-ink mb-1">Entrar na sua conta</h2>
      <p className="text-gray-500 mb-6">Acompanhe seus pedidos e use seus endereços salvos.</p>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className={labelCls}>E-mail</label>
          <input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)}
            autoComplete="email" placeholder="seu@email.com" autoFocus maxLength={254}
            aria-invalid={fields.email ? true : undefined}
            aria-describedby={fields.email ? 'login-email-erro' : undefined}
            className={inputCls} />
          <ErrorText id="login-email-erro" message={fields.email} />
        </div>
        <div>
          <label htmlFor="login-password" className={labelCls}>Senha</label>
          <PasswordInput id="login-password" value={password} onChange={setPassword}
            autoComplete="current-password" placeholder="Sua senha" error={fields.password} />
          <ErrorText id="login-password-erro" message={fields.password} />
        </div>
        {error && <p role="alert" className={alertCls}>{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full h-12 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-70 focus:outline-none focus:ring-4 focus:ring-leaf-100">
          {loading && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <p className="text-sm text-center text-gray-500 mt-4">
        Não tem conta?{' '}
        <button type="button" onClick={onRegister} className="text-leaf-700 font-semibold underline-offset-4 hover:underline min-h-8">Criar conta</button>
      </p>
    </ModalWrapper>
  )
}

function RegisterModal({ onClose, onLogin, onRegister }: {
  onClose: () => void
  onLogin: () => void
  onRegister: (name: string, email: string, password: string, phone: string) => Promise<AuthResult>
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState<FieldErrors>({})
  const sending = useRef(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (sending.current) return
    const local: FieldErrors = {}
    if (name.trim().length < 3) local.name = 'Informe seu nome completo'
    else if (name.trim().length > 100) local.name = 'Use até 100 caracteres'
    if (!email.trim()) local.email = 'Informe seu e-mail'
    else if (!isValidEmail(email)) local.email = 'Digite um e-mail válido'
    if (!isValidPhone(phone)) local.phone = 'Telefone inválido. Inclua o DDD'
    if (!isStrongPassword(password)) local.password = 'A senha não cumpre todos os requisitos abaixo'
    setFields(local)
    setError('')
    if (Object.keys(local).length) return

    sending.current = true
    setLoading(true)
    const result = await onRegister(name.trim(), email.trim(), password, phone.trim())
    sending.current = false
    setLoading(false)
    if (!result.ok) {
      setError(result.error)
      setFields(result.fields)
    }
  }

  return (
    <ModalWrapper onClose={onClose}>
      <BrandMark />
      <h2 id="auth-title" className="text-2xl font-bold text-ink mb-1">Criar sua conta</h2>
      <p className="text-gray-500 mb-6">Leva menos de um minuto e agiliza suas próximas compras.</p>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="register-name" className={labelCls}>Nome completo</label>
          <input id="register-name" type="text" value={name} onChange={e => setName(e.target.value)}
            autoComplete="name" placeholder="João da Silva" autoFocus maxLength={100}
            aria-invalid={fields.name ? true : undefined}
            aria-describedby={fields.name ? 'register-name-erro' : undefined}
            className={inputCls} />
          <ErrorText id="register-name-erro" message={fields.name} />
        </div>
        <div>
          <label htmlFor="register-email" className={labelCls}>E-mail</label>
          <input id="register-email" type="email" value={email} onChange={e => setEmail(e.target.value)}
            autoComplete="email" placeholder="seu@email.com" maxLength={254}
            aria-invalid={fields.email ? true : undefined}
            aria-describedby={fields.email ? 'register-email-erro' : undefined}
            className={inputCls} />
          <ErrorText id="register-email-erro" message={fields.email} />
        </div>
        <div>
          <label htmlFor="register-phone" className={labelCls}>Telefone ou WhatsApp</label>
          <input id="register-phone" type="tel" value={phone} onChange={e => setPhone(formatPhone(e.target.value))}
            autoComplete="tel" placeholder="(11) 99999-0000"
            aria-invalid={fields.phone ? true : undefined}
            aria-describedby={fields.phone ? 'register-phone-erro' : undefined}
            className={inputCls} />
          <ErrorText id="register-phone-erro" message={fields.phone} />
        </div>
        <div>
          <label htmlFor="register-password" className={labelCls}>Senha</label>
          <PasswordInput id="register-password" value={password} onChange={setPassword}
            autoComplete="new-password" placeholder="Crie uma senha forte"
            error={fields.password} describedBy="password-rules" />
          <ErrorText id="register-password-erro" message={fields.password} />
          <PasswordChecklist password={password} />
        </div>
        {error && <p role="alert" className={alertCls}>{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full h-12 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-70 focus:outline-none focus:ring-4 focus:ring-leaf-100">
          {loading && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
          {loading ? 'Criando conta…' : 'Criar conta'}
        </button>
      </form>
      <p className="text-sm text-center text-gray-500 mt-4">
        Já tem conta?{' '}
        <button type="button" onClick={onLogin} className="text-leaf-700 font-semibold underline-offset-4 hover:underline min-h-8">Entrar</button>
      </p>
    </ModalWrapper>
  )
}

function BrandMark() {
  return (
    <Logo tone="dark" className="mb-6" />
  )
}

function ModalWrapper({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <>
      <div aria-hidden className="fixed inset-0 bg-leaf-900/50 z-50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 pointer-events-none">
        <div role="dialog" aria-modal="true" aria-labelledby="auth-title"
          className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-md p-6 sm:p-8 pointer-events-auto relative max-h-[92vh] overflow-y-auto">
          <button onClick={onClose} aria-label="Fechar"
            className="absolute top-4 right-4 w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
          {children}
        </div>
      </div>
    </>
  )
}
