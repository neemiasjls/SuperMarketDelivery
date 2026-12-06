import { describe, expect, it } from 'vitest'
import { calcTotals } from '../src/domain/pricing'
import { buildSlots, findWindow, slotKey, SLOT_CAPACITY } from '../src/domain/delivery'
import { canTransition, customerCanCancel } from '../src/domain/orderStatus'
import { clean } from '../src/lib/http'

describe('preço do pedido', () => {
  it('cobra R$ 9,90 de frete abaixo de R$ 100', () => {
    expect(calcTotals([{ priceCents: 9999, quantity: 1 }], 'cash')).toEqual({
      subtotalCents: 9999, discountCents: 0, deliveryFeeCents: 990, totalCents: 10989,
    })
  })

  it('dá frete grátis a partir de R$ 100', () => {
    expect(calcTotals([{ priceCents: 5000, quantity: 2 }], 'cash').deliveryFeeCents).toBe(0)
  })

  it('dá 5% de desconto no Pix sobre os produtos, sem perder o frete grátis', () => {
    expect(calcTotals([{ priceCents: 10000, quantity: 1 }], 'pix')).toEqual({
      subtotalCents: 10000, discountCents: 500, deliveryFeeCents: 0, totalCents: 9500,
    })
  })

  it('não acumula erro de centavos', () => {
    expect(calcTotals([{ priceCents: 10, quantity: 3 }, { priceCents: 20, quantity: 1 }], 'cash').subtotalCents).toBe(50)
  })
})

describe('janelas de entrega', () => {
  // 2026-12-07 é segunda-feira; 13:00 UTC = 10:00 em Brasília.
  const monday10h = new Date('2026-12-07T13:00:00Z')

  it('oferece 4 dias e fecha as janelas de hoje que já passaram ou estão em cima da hora', () => {
    const days = buildSlots(monday10h)
    expect(days.map(d => d.date)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'])
    expect(days[0].label).toBe('Hoje')
    expect(days[0].windows.map(w => [w.id, w.available])).toEqual([
      ['08-10', false], ['10-12', false], ['14-16', true], ['16-18', true], ['18-20', true],
    ])
    expect(days[1].windows.every(w => w.available)).toBe(true)
  })

  it('domingo só entrega de manhã', () => {
    const saturday = new Date('2026-12-12T13:00:00Z')
    expect(buildSlots(saturday)[1].windows.map(w => w.id)).toEqual(['08-10', '10-12'])
  })

  it('fecha a janela lotada', () => {
    const counts = new Map([[slotKey('2026-12-08', '8h às 10h'), SLOT_CAPACITY]])
    const days = buildSlots(monday10h, counts)
    expect(findWindow(days, '2026-12-08', '08-10')?.available).toBe(false)
    expect(findWindow(days, '2026-12-08', '10-12')?.available).toBe(true)
    expect(findWindow(days, '2026-12-25', '08-10')).toBeNull()
  })
})

describe('status do pedido', () => {
  it('só avança pelo caminho permitido', () => {
    expect(canTransition('confirmed', 'preparing')).toBe(true)
    expect(canTransition('confirmed', 'delivered')).toBe(false)
    expect(canTransition('delivered', 'cancelled')).toBe(false)
    expect(canTransition('cancelled', 'confirmed')).toBe(false)
  })

  it('cliente só cancela antes da separação', () => {
    expect(customerCanCancel('pending')).toBe(true)
    expect(customerCanCancel('confirmed')).toBe(true)
    expect(customerCanCancel('preparing')).toBe(false)
  })
})

describe('limpeza de texto', () => {
  it('tira marcação e caracteres de controle, mas mantém apóstrofo e acento', () => {
    expect(clean("  <b>Caixa d'Água</b>\u0000 \n ")).toBe("bCaixa d'Água/b")
    expect(clean("Joana D'Arc  Conceição")).toBe("Joana D'Arc Conceição")
  })
})
