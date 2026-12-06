'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem, Product } from '@/types'
import { api } from '@/lib/api'
import { MAX_CART_ITEMS, MAX_QTY_PER_ITEM } from '@/lib/shop'

export interface CartChanges {
  removed: string[]      // nomes dos produtos que saíram da loja
  reduced: string[]      // nomes com quantidade reduzida por falta de estoque
  priceChanged: string[] // nomes com preço diferente do que estava no carrinho
}

interface CartStore {
  items: CartItem[]
  isOpen: boolean
  addItem: (product: Product) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  // Confere preço, estoque e disponibilidade no servidor e corrige o carrinho.
  syncWithServer: () => Promise<CartChanges>
  toggleCart: () => void
  openCart: () => void
  closeCart: () => void
  getTotal: () => number
  getSubtotal: () => number
  getDiscount: () => number
  getItemCount: () => number
}

const maxFor = (product: Product) => Math.max(0, Math.min(MAX_QTY_PER_ITEM, product.stock))

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (product) => {
        const { items } = get()
        const limit = maxFor(product)
        if (limit === 0) return
        const existing = items.find(i => i.product.id === product.id)
        if (existing) {
          if (existing.quantity >= limit) return
          set({
            items: items.map(i =>
              i.product.id === product.id ? { product, quantity: i.quantity + 1 } : i
            ),
          })
        } else {
          if (items.length >= MAX_CART_ITEMS) return
          set({ items: [...items, { product, quantity: 1 }] })
        }
      },

      removeItem: (productId) =>
        set(s => ({ items: s.items.filter(i => i.product.id !== productId) })),

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }
        set(s => ({
          items: s.items.map(i =>
            i.product.id === productId
              ? { ...i, quantity: Math.min(Math.floor(quantity), Math.max(1, maxFor(i.product))) }
              : i
          ),
        }))
      },

      clearCart: () => set({ items: [] }),

      syncWithServer: async () => {
        const changes: CartChanges = { removed: [], reduced: [], priceChanged: [] }
        const current = get().items
        if (!current.length) return changes

        const { data } = await api.products.list({ ids: current.map(i => i.product.id), limit: 100 })
        const fresh = new Map(data.map(p => [p.id, p]))
        const next: CartItem[] = []

        for (const item of current) {
          const product = fresh.get(item.product.id)
          if (!product || product.stock <= 0) {
            changes.removed.push(item.product.name)
            continue
          }
          if (product.price !== item.product.price) changes.priceChanged.push(product.name)
          const quantity = Math.min(item.quantity, maxFor(product))
          if (quantity < item.quantity) changes.reduced.push(product.name)
          next.push({ product, quantity })
        }

        set({ items: next })
        return changes
      },

      toggleCart: () => set(s => ({ isOpen: !s.isOpen })),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      getSubtotal: () =>
        get().items.reduce((sum, i) => sum + Math.round(i.product.price * 100) * i.quantity, 0) / 100,

      // Economia em relação ao preço "de": só informativo, não entra no total.
      getDiscount: () =>
        get().items.reduce((sum, i) => {
          if (!i.product.originalPrice) return sum
          return sum + Math.round((i.product.originalPrice - i.product.price) * 100) * i.quantity
        }, 0) / 100,

      getTotal: () => get().getSubtotal(),

      getItemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    {
      name: 'cart-storage',
      // Só os itens vão para o localStorage; abrir/fechar é estado de tela.
      partialize: s => ({ items: s.items }),
      merge: (persisted, current) => ({
        ...current,
        items: (persisted as Partial<CartStore> | undefined)?.items ?? current.items,
      }),
    }
  )
)
