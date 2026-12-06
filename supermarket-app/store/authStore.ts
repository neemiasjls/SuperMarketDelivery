'use client'
import { create } from 'zustand'
import type { Address, User } from '@/types'
import { api, ApiError, setUnauthorizedHandler } from '@/lib/api'

export type AuthResult = { ok: true } | { ok: false; error: string; fields: Record<string, string> }

interface AuthStore {
  user: User | null
  addresses: Address[]
  // false até a primeira consulta de sessão terminar: evita piscar "deslogado".
  ready: boolean
  isLoginOpen: boolean
  isRegisterOpen: boolean
  init: () => Promise<void>
  refresh: () => Promise<void>
  login: (email: string, password: string) => Promise<AuthResult>
  register: (name: string, email: string, password: string, phone: string) => Promise<AuthResult>
  logout: () => Promise<void>
  setUser: (user: User) => void
  openLogin: () => void
  closeLogin: () => void
  openRegister: () => void
  closeRegister: () => void
}

function failure(err: unknown): AuthResult {
  if (err instanceof ApiError) return { ok: false, error: err.message, fields: err.fields }
  return { ok: false, error: 'Não foi possível concluir. Tente de novo.', fields: {} }
}

let started = false

// A sessão vive em cookie httpOnly no servidor. Nada de token ou dado pessoal no
// localStorage: o usuário é consultado a cada carregamento da página.
export const useAuthStore = create<AuthStore>()((set, get) => ({
  user: null,
  addresses: [],
  ready: false,
  isLoginOpen: false,
  isRegisterOpen: false,

  init: async () => {
    if (started) return
    started = true
    setUnauthorizedHandler(() => set({ user: null, addresses: [] }))
    // Limpa o que versões antigas do site guardavam no navegador.
    try {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth-storage')
    } catch { /* navegador sem localStorage */ }
    await get().refresh()
  },

  refresh: async () => {
    try {
      const { user, addresses } = await api.auth.session()
      set({ user, addresses, ready: true })
    } catch {
      set({ ready: true })
    }
  },

  login: async (email, password) => {
    try {
      await api.auth.login({ email, password })
      await get().refresh()
      set({ isLoginOpen: false })
      return { ok: true }
    } catch (err) {
      return failure(err)
    }
  },

  register: async (name, email, password, phone) => {
    try {
      await api.auth.register({ name, email, password, phone })
      await get().refresh()
      set({ isRegisterOpen: false })
      return { ok: true }
    } catch (err) {
      return failure(err)
    }
  },

  logout: async () => {
    try {
      await api.auth.logout()
    } finally {
      set({ user: null, addresses: [] })
    }
  },

  setUser: user => set({ user }),
  openLogin: () => set({ isLoginOpen: true, isRegisterOpen: false }),
  closeLogin: () => set({ isLoginOpen: false }),
  openRegister: () => set({ isRegisterOpen: true, isLoginOpen: false }),
  closeRegister: () => set({ isRegisterOpen: false }),
}))
