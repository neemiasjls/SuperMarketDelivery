// Dinheiro trafega em reais na API e fica em centavos no banco.
export const toCents = (reais: number): number => Math.round(reais * 100)
export const toReais = (cents: number): number => Math.round(cents) / 100
