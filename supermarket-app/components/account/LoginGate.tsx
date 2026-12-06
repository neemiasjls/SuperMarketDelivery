'use client'
import { useEffect, useRef } from 'react'
import { Loader2, Lock } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'

// Mostra o conteúdo só para quem está logado. Enquanto a sessão não foi consultada
// (ready=false) mostra "carregando", para não piscar "faça login" para quem já entrou.
export function LoginGate({ title, description, autoOpen = false, children }: {
  title: string
  description: string
  // Abre o modal de login sozinho (uma vez) quando descobre que não há sessão.
  autoOpen?: boolean
  children: React.ReactNode
}) {
  const ready = useAuthStore(s => s.ready)
  const user = useAuthStore(s => s.user)
  const openLogin = useAuthStore(s => s.openLogin)
  const opened = useRef(false)

  useEffect(() => {
    if (autoOpen && ready && !user && !opened.current) {
      opened.current = true
      openLogin()
    }
  }, [autoOpen, ready, user, openLogin])

  if (!ready) return <PageLoading label="Carregando sua conta…" />

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-leaf-50 text-leaf-700 mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-ink mb-2">{title}</h1>
        <p className="text-gray-500 mb-6">{description}</p>
        <button type="button" onClick={openLogin}
          className="bg-leaf-700 text-white px-8 h-12 rounded-xl font-semibold hover:bg-leaf-800 transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100">
          Entrar na minha conta
        </button>
      </div>
    )
  }

  return <>{children}</>
}

export function PageLoading({ label }: { label: string }) {
  return (
    <div role="status" className="max-w-3xl mx-auto px-4 py-20 flex items-center justify-center gap-2 text-gray-500">
      <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none" />
      <span>{label}</span>
    </div>
  )
}
