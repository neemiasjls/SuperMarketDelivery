'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useState, useRef, useEffect, useId } from 'react'
import { useRouter } from 'next/navigation'
import { Search, ShoppingCart, User, X, LogOut, Package, LayoutDashboard } from 'lucide-react'
import type { Product } from '@/types'
import { useCartStore } from '@/store/cartStore'
import { useAuthStore } from '@/store/authStore'
import { api } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { useMounted } from '@/lib/catalog-mounted'
import { Logo } from '@/components/ui/Logo'

const SUGGESTION_DEBOUNCE_MS = 250
const MIN_QUERY = 2

type SuggestStatus = 'idle' | 'loading' | 'done' | 'error'

export function Header() {
  const router = useRouter()
  const toggleCart = useCartStore(s => s.toggleCart)
  const cartCount = useCartStore(s => s.getItemCount())
  const cartTotal = useCartStore(s => s.getTotal())
  const { user, ready, openLogin, openRegister, logout } = useAuthStore()

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Product[]>([])
  const [status, setStatus] = useState<SuggestStatus>('idle')
  const [showResults, setShowResults] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Cada busca ganha um número; só a resposta da mais recente é aproveitada.
  const latestRequest = useRef(0)
  const suggestionsId = useId()
  const userMenuId = useId()

  // O carrinho vem do localStorage: até montar, mostra o estado neutro do servidor.
  const mounted = useMounted()
  const itemCount = mounted ? cartCount : 0
  const total = mounted ? cartTotal : 0

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowResults(false)
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setShowUserMenu(false)
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setShowResults(false)
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [])

  function handleQueryChange(value: string) {
    setQuery(value)
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    const term = value.trim()
    if (term.length < MIN_QUERY) {
      latestRequest.current++ // descarta respostas ainda a caminho
      setResults([])
      setStatus('idle')
      setShowResults(false)
      return
    }
    setStatus('loading')
    setShowResults(true)
    debounceTimer.current = setTimeout(async () => {
      const requestId = ++latestRequest.current
      try {
        const { data } = await api.products.list({ q: term, limit: 6 })
        if (requestId !== latestRequest.current) return
        setResults(data)
        setStatus('done')
      } catch {
        if (requestId !== latestRequest.current) return
        setResults([])
        setStatus('error')
      }
    }, SUGGESTION_DEBOUNCE_MS)
  }

  function clearSearch() {
    handleQueryChange('')
  }

  function goToResults() {
    const term = query.trim()
    if (!term) return
    setShowResults(false)
    router.push(`/produtos?busca=${encodeURIComponent(term.slice(0, 100))}`)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    goToResults()
  }

  function openProduct(slug: string) {
    clearSearch()
    router.push(`/produto/${slug}`)
  }

  async function handleLogout() {
    setShowUserMenu(false)
    try {
      await logout()
    } catch {
      // A sessão local já foi limpa pelo store, mesmo se o servidor não respondeu.
    }
  }

  const term = query.trim()

  return (
    <header className="bg-leaf-800">
      <div className="max-w-7xl mx-auto px-4 py-3 md:py-0 md:h-[68px] flex flex-wrap md:flex-nowrap items-center gap-x-3 md:gap-x-4 gap-y-3">

        <Link href="/" className="flex-shrink-0" aria-label="Supermercado, página inicial">
          <Logo showTagline />
        </Link>

        {/* Busca */}
        <div ref={searchRef} role="search" className="order-last md:order-none basis-full md:basis-auto flex-1 relative">
          <form onSubmit={handleSubmit}>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-leaf-600" aria-hidden />
              <input
                type="search"
                aria-label="Buscar produtos"
                aria-controls={suggestionsId}
                autoComplete="off"
                maxLength={100}
                value={query}
                onChange={e => handleQueryChange(e.target.value)}
                onFocus={() => { if (term.length >= MIN_QUERY) setShowResults(true) }}
                placeholder="Buscar arroz, banana, picanha…"
                className="w-full pl-10 pr-10 h-11 rounded-xl text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-yolk-300/60 bg-white border-0"
              />
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>

          {showResults && term.length >= MIN_QUERY && (
            <div id={suggestionsId} className="absolute top-full mt-2 left-0 right-0 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
              {status === 'loading' && results.length === 0 ? (
                <p className="p-4 text-sm text-gray-500 text-center" role="status">Buscando…</p>
              ) : status === 'error' ? (
                <p className="p-4 text-sm text-gray-500 text-center" role="status">
                  Não foi possível buscar agora. Aperte Enter para ver a página de resultados.
                </p>
              ) : results.length === 0 ? (
                <div className="p-4 text-center" role="status">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-100 text-slate-400 mb-2">
                    <Search className="w-6 h-6" aria-hidden />
                  </div>
                  <p className="text-sm text-gray-500">
                    Nenhum produto encontrado para &ldquo;{term}&rdquo;. Tente outro nome ou a marca.
                  </p>
                </div>
              ) : (
                <>
                  <ul aria-label="Sugestões de produtos">
                    {results.map(p => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => openProduct(p.slug)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-leaf-50 focus:bg-leaf-50 focus:outline-none transition-colors text-left"
                        >
                          <div className="w-10 h-10 relative flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
                            <Image src={p.image} alt="" fill sizes="40px" className="object-contain p-1" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-ink truncate font-medium">{p.name}</p>
                            <p className="text-xs text-gray-400">{p.stock > 0 ? p.category : 'Indisponível'}</p>
                          </div>
                          <span className="text-sm font-bold text-leaf-700 flex-shrink-0 tabular-nums">{formatCurrency(p.price)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={goToResults}
                    className="w-full text-center text-sm text-leaf-700 font-semibold py-3 hover:bg-leaf-50 border-t border-gray-100"
                  >
                    Ver todos os resultados para &ldquo;{term}&rdquo;
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Conta */}
        <div ref={userMenuRef} className="relative flex-shrink-0 ml-auto md:ml-0">
          {!ready ? (
            // Enquanto a sessão é consultada, nem "Entrar" nem o avatar: evita piscar.
            <div aria-hidden className="w-9 h-9 rounded-full bg-leaf-700 motion-safe:animate-pulse" />
          ) : user ? (
            <>
              <button
                type="button"
                onClick={() => setShowUserMenu(v => !v)}
                aria-expanded={showUserMenu}
                aria-controls={userMenuId}
                aria-label={`Conta de ${user.name.split(' ')[0]}`}
                className="flex items-center gap-2 text-white hover:text-leaf-100 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-leaf-600 flex items-center justify-center font-display font-bold text-base">
                  {(user.name.trim()[0] ?? '?').toUpperCase()}
                </div>
                <span className="hidden lg:block text-sm font-medium max-w-24 truncate">
                  {user.name.split(' ')[0]}
                </span>
              </button>
              {showUserMenu && (
                <div id={userMenuId} className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50">
                  <div className="px-4 py-2 border-b border-gray-100 mb-1">
                    <p className="text-sm font-bold text-ink truncate">{user.name}</p>
                    <p className="text-xs text-gray-400 truncate">{user.email}</p>
                  </div>
                  {user.role === 'admin' && (
                    <Link
                      href="/admin"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-leaf-800 hover:bg-leaf-50 transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4" aria-hidden /> Painel da loja
                    </Link>
                  )}
                  <Link
                    href="/minha-conta"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-leaf-50 hover:text-leaf-700 transition-colors"
                  >
                    <User className="w-4 h-4" aria-hidden /> Minha conta
                  </Link>
                  <Link
                    href="/meus-pedidos"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-leaf-50 hover:text-leaf-700 transition-colors"
                  >
                    <Package className="w-4 h-4" aria-hidden /> Meus pedidos
                  </Link>
                  <hr className="my-1 border-gray-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-tomato-600 hover:bg-tomato-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" aria-hidden /> Sair da conta
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={openLogin}
                aria-label="Entrar na conta"
                className="sm:hidden w-11 h-11 rounded-xl text-white hover:bg-leaf-700 flex items-center justify-center transition-colors"
              >
                <User className="w-5 h-5" />
              </button>
              <div className="hidden sm:flex flex-col items-end text-xs leading-tight">
                <button type="button" onClick={openLogin} className="text-white hover:text-yolk-300 font-semibold transition-colors">
                  Entrar
                </button>
                <button type="button" onClick={openRegister} className="text-leaf-200 hover:text-white transition-colors">
                  Criar conta
                </button>
              </div>
            </>
          )}
        </div>

        {/* Carrinho */}
        <button
          type="button"
          onClick={toggleCart}
          aria-label={itemCount > 0 ? `Abrir carrinho com ${itemCount} ${itemCount === 1 ? 'item' : 'itens'}` : 'Abrir carrinho'}
          className="relative flex items-center gap-2 bg-yolk-400 hover:bg-yolk-300 text-leaf-900 px-4 h-11 rounded-xl transition-colors flex-shrink-0 font-semibold text-sm"
        >
          <ShoppingCart className="w-5 h-5" aria-hidden />
          <span className="hidden sm:block">Carrinho</span>
          {itemCount > 0 && (
            <>
              <span aria-hidden className="absolute -top-2 -right-2 min-w-[1.25rem] h-5 bg-tomato-500 text-white ring-2 ring-leaf-800 rounded-full text-xs font-bold flex items-center justify-center px-1">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
              <span className="hidden md:block font-bold tabular-nums">{formatCurrency(total)}</span>
            </>
          )}
        </button>

      </div>
    </header>
  )
}
