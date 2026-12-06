'use client'
import { useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'

// Consulta a sessão uma vez, quando o site abre.
export function SessionLoader() {
  const init = useAuthStore(s => s.init)
  useEffect(() => {
    void init()
  }, [init])
  return null
}
