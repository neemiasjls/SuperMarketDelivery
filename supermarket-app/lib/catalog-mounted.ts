'use client'
import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

// false no servidor e na hidratação, true depois. Dados do localStorage (carrinho)
// só aparecem depois disso, para o HTML do servidor e o do navegador baterem.
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false)
}
