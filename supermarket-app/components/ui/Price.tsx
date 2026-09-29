import { cn } from '@/lib/utils'

interface PriceProps {
  value: number
  unit?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizes = {
  sm: { int: 'text-lg',  cents: 'text-[10px]', currency: 'text-[10px]' },
  md: { int: 'text-2xl', cents: 'text-xs',     currency: 'text-[11px]' },
  lg: { int: 'text-4xl', cents: 'text-base',   currency: 'text-sm' },
  xl: { int: 'text-6xl', cents: 'text-2xl',    currency: 'text-lg' },
}

/**
 * Preço no estilo da etiqueta de gôndola: reais grandes, centavos
 * sobrescritos e a unidade logo abaixo dos centavos.
 */
export function Price({ value, unit, size = 'md', className }: PriceProps) {
  const [int, cents] = value.toFixed(2).split('.')
  const intLabel = Number(int).toLocaleString('pt-BR')
  const s = sizes[size]

  return (
    <span
      className={cn('inline-flex items-start font-display font-extrabold leading-none tabular-nums', className)}
      aria-label={`R$ ${intLabel},${cents}${unit ? ` por ${unit}` : ''}`}
    >
      <span aria-hidden className={cn('mt-[0.2em] mr-0.5 font-bold opacity-70', s.currency)}>R$</span>
      <span aria-hidden className={cn('tracking-tight', s.int)}>{intLabel}</span>
      <span aria-hidden className="flex flex-col items-start">
        <span className={cn('mt-[0.15em]', s.cents)}>,{cents}</span>
        {unit && (
          <span className={cn('mt-0.5 font-sans font-medium opacity-60', s.currency)}>/{unit}</span>
        )}
      </span>
    </span>
  )
}
