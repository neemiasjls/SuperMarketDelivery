'use client'
import { useState, useEffect } from 'react'
import { X, Eye, EyeOff, Loader2, Check, Circle } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Logo } from '@/components/ui/Logo'

const inputCls = 'w-full h-12 bg-white border border-gray-300 rounded-xl px-3.5 text-[15px] text-ink placeholder:text-gray-400 focus:outline-none focus:border-leaf-600 focus:ring-4 focus:ring-leaf-100 transition-shadow'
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

// ── Regras de senha forte (compartilhadas com o checklist em tempo real) ────────
const PASSWORD_RULES: { key: string; label: string; test: (p: string) => boolean }[] = [
  { key: 'len',     label: 'No mínimo 8 caracteres',          test: p => p.length >= 8 },
  { key: 'upper',   label: 'Uma letra maiúscula (A–Z)',       test: p => /[A-Z]/.test(p) },
  { key: 'lower',   label: 'Uma letra minúscula (a–z)',       test: p => /[a-z]/.test(p) },
  { key: 'number',  label: 'Um número (0–9)',                 test: p => /[0-9]/.test(p) },
  { key: 'special', label: 'Um caractere especial (!@#$…)',   test: p => /[^A-Za-z0-9]/.test(p) },
]

function isStrongPassword(p: string): boolean {
  return PASSWORD_RULES.every(r => r.test(p))
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// Formata o telefone como (XX) XXXXX-XXXX enquanto o usuário digita
function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 2) return digits
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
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

function LoginModal({ onClose, onRegister, onLogin }: {
  onClose: () => void
  onRegister: () => void
  onLogin: (email: string, password: string) => Promise<boolean>
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!email || !password) { setError('Preencha todos os campos.'); return }
    if (!isValidEmail(email)) { setError('Digite um e-mail válido.'); return }
    setLoading(true)
    const ok = await onLogin(email, password)
    setLoading(false)
    if (!ok) setError('E-mail ou senha incorretos.')
  }

  return (
    <ModalWrapper onClose={onClose}>
      <BrandMark />
      <h2 id="auth-title" className="text-2xl font-bold text-ink mb-1">Entrar na sua conta</h2>
      <p className="text-gray-500 mb-6">Acompanhe seus pedidos e use seus endereços salvos.</p>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <label className="block">
          <span className={labelCls}>E-mail</span>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="seu@email.com"
            className={inputCls} />
        </label>
        <div>
          <label htmlFor="login-password" className={labelCls}>Senha</label>
          <div className="relative">
            <input id="login-password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Sua senha"
              className={`${inputCls} pr-11`} />
            <button type="button" onClick={() => setShowPw(v => !v)}
              aria-label={showPw ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-gray-500 hover:text-ink hover:bg-gray-100 transition-colors">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-tomato-700 bg-tomato-50 border border-tomato-100 rounded-xl px-3.5 py-2.5">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full h-12 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-70">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <p className="text-sm text-center text-gray-500 mt-4">
        Não tem conta?{' '}
        <button onClick={onRegister} className="text-leaf-700 font-semibold underline-offset-4 hover:underline">Criar conta</button>
      </p>
    </ModalWrapper>
  )
}

function RegisterModal({ onClose, onLogin, onRegister }: {
  onClose: () => void
  onLogin: () => void
  onRegister: (name: string, email: string, password: string, phone: string) => Promise<boolean>
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const phoneDigits = phone.replace(/\D/g, '')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      setError('Preencha todos os campos.'); return
    }
    if (name.trim().length < 3) {
      setError('Informe seu nome completo.'); return
    }
    if (!isValidEmail(email)) {
      setError('Digite um e-mail válido.'); return
    }
    if (phoneDigits.length < 10) {
      setError('Telefone inválido. Inclua o DDD.'); return
    }
    if (!isStrongPassword(password)) {
      setError('A senha não cumpre todos os requisitos abaixo.'); return
    }

    setLoading(true)
    const ok = await onRegister(name.trim(), email.trim(), password, phone.trim())
    setLoading(false)
    if (!ok) setError('Não foi possível criar a conta. Tente outro e-mail.')
  }

  return (
    <ModalWrapper onClose={onClose}>
      <BrandMark />
      <h2 id="auth-title" className="text-2xl font-bold text-ink mb-1">Criar sua conta</h2>
      <p className="text-gray-500 mb-6">Leva menos de um minuto e agiliza suas próximas compras.</p>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <label className="block">
          <span className={labelCls}>Nome completo</span>
          <input type="text" value={name} onChange={e => setName(e.target.value)}
            autoComplete="name" placeholder="João da Silva"
            className={inputCls} />
        </label>
        <label className="block">
          <span className={labelCls}>E-mail</span>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            autoComplete="email" placeholder="seu@email.com"
            className={inputCls} />
        </label>
        <label className="block">
          <span className={labelCls}>Telefone/WhatsApp</span>
          <input type="tel" value={phone} onChange={e => setPhone(formatPhone(e.target.value))}
            autoComplete="tel" placeholder="(11) 99999-0000"
            className={inputCls} />
        </label>
        <div>
          <label htmlFor="register-password" className={labelCls}>Senha</label>
          <div className="relative">
            <input id="register-password" type={showPw ? 'text' : 'password'} aria-describedby="password-rules" value={password} onChange={e => setPassword(e.target.value)}
              autoComplete="new-password" placeholder="Crie uma senha forte"
              className={`${inputCls} pr-11`} />
            <button type="button" onClick={() => setShowPw(v => !v)}
              aria-label={showPw ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-gray-500 hover:text-ink hover:bg-gray-100 transition-colors">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <PasswordChecklist password={password} />
        </div>
        {error && <p role="alert" className="text-sm text-tomato-700 bg-tomato-50 border border-tomato-100 rounded-xl px-3.5 py-2.5">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full h-12 bg-leaf-700 hover:bg-leaf-800 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-70">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? 'Criando conta…' : 'Criar conta'}
        </button>
      </form>
      <p className="text-sm text-center text-gray-500 mt-4">
        Já tem conta?{' '}
        <button onClick={onLogin} className="text-leaf-700 font-semibold underline-offset-4 hover:underline">Entrar</button>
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
