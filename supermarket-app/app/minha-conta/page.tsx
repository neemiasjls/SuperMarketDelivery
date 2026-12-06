'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight, Loader2, LogOut, Package } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { LoginGate } from '@/components/account/LoginGate'
import { ProfileForm } from '@/components/account/ProfileForm'
import { PasswordForm } from '@/components/account/PasswordForm'
import { AddressBook } from '@/components/account/AddressBook'
import { DangerZone } from '@/components/account/DangerZone'

export default function MinhaContaPage() {
  return (
    <LoginGate title="Entre para ver sua conta" description="Gerencie seus dados, endereços e pedidos.">
      <Account />
    </LoginGate>
  )
}

function Account() {
  const user = useAuthStore(s => s.user)
  const logout = useAuthStore(s => s.logout)
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)

  if (!user) return null

  async function signOut() {
    setLeaving(true)
    try {
      await logout()
    } finally {
      router.replace('/')
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-4">
          <span aria-hidden className="w-14 h-14 rounded-full bg-leaf-100 grid place-items-center text-2xl font-bold text-leaf-700">
            {user.name.trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-ink">Minha conta</h1>
            <p className="text-sm text-gray-500">{user.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/meus-pedidos"
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-gray-300 bg-white text-gray-700 font-medium hover:border-leaf-600 hover:text-leaf-800 transition-colors">
            <Package className="w-4 h-4" /> Meus pedidos <ChevronRight className="w-4 h-4" aria-hidden />
          </Link>
          <button type="button" onClick={signOut} disabled={leaving}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-gray-300 bg-white text-gray-700 font-medium hover:border-tomato-300 hover:text-tomato-700 transition-colors disabled:opacity-60">
            {leaving ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" /> : <LogOut className="w-4 h-4" />}
            Sair da conta
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <div className="space-y-6">
          <ProfileForm key={user.id} user={user} />
          <PasswordForm />
        </div>
        <div className="space-y-6">
          <AddressBook />
          <DangerZone isAdmin={user.role === 'admin'} />
        </div>
      </div>
    </div>
  )
}
