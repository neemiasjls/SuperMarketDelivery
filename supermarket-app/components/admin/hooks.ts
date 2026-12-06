'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from './format'

interface QueryState<T> {
  key: string
  data?: T
  error?: string
  updatedAt?: Date
}

// Busca dados de uma tela do painel. Ao trocar a `key` (filtros, página) mostra
// carregando; ao recarregar a mesma key mantém os dados na tela até a resposta chegar.
export function useAdminQuery<T>(key: string, fetcher: () => Promise<T>) {
  const [state, setState] = useState<QueryState<T> | null>(null)
  const [tick, setTick] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const fetcherRef = useRef(fetcher)

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    let alive = true
    fetcherRef.current().then(
      data => {
        if (alive) setState({ key, data, updatedAt: new Date() })
      },
      err => {
        if (!alive) return
        setState(prev => ({
          key,
          data: prev?.key === key ? prev.data : undefined,
          updatedAt: prev?.key === key ? prev.updatedAt : undefined,
          error: errorMessage(err, 'Não foi possível carregar. Tente de novo.'),
        }))
      },
    ).finally(() => {
      if (alive) setRefreshing(false)
    })
    return () => {
      alive = false
    }
  }, [key, tick])

  const reload = useCallback(() => {
    setRefreshing(true)
    setTick(t => t + 1)
  }, [])

  const setData = useCallback((data: T) => {
    setState({ key, data, updatedAt: new Date() })
  }, [key])

  const current = state?.key === key ? state : null
  return {
    data: current?.data,
    error: current?.error,
    updatedAt: current?.updatedAt,
    loading: current === null,
    refreshing,
    reload,
    setData,
  }
}

// Chama `reload` a cada `ms` enquanto a aba está visível; ao voltar para a aba, atualiza na hora.
export function useAutoRefresh(reload: () => void, ms = 30_000) {
  useEffect(() => {
    let timer: number | undefined
    const stop = () => {
      if (timer !== undefined) window.clearInterval(timer)
      timer = undefined
    }
    const start = () => {
      stop()
      timer = window.setInterval(reload, ms)
    }
    const onVisibility = () => {
      if (document.hidden) {
        stop()
      } else {
        reload()
        start()
      }
    }
    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reload, ms])
}
