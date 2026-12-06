'use client'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export type CheckoutStep = 'address' | 'delivery' | 'payment' | 'review'

export const CHECKOUT_STEPS: { id: CheckoutStep; label: string }[] = [
  { id: 'address', label: 'Endereço' },
  { id: 'delivery', label: 'Entrega' },
  { id: 'payment', label: 'Pagamento' },
  { id: 'review', label: 'Revisão' },
]

// Etapas já visitadas podem ser reabertas com um clique; as próximas, não.
export function CheckoutSteps({ current, reached, onGo }: {
  current: CheckoutStep
  reached: number
  onGo: (step: CheckoutStep) => void
}) {
  const currentIndex = CHECKOUT_STEPS.findIndex(s => s.id === current)
  return (
    <nav aria-label="Etapas do pedido" className="mb-6">
      <ol className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
        {CHECKOUT_STEPS.map((step, i) => {
          const done = i < currentIndex
          const active = i === currentIndex
          const clickable = i <= reached && !active
          return (
            <li key={step.id} className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
              {i > 0 && <span aria-hidden className={cn('w-4 sm:w-8 h-px', i <= currentIndex ? 'bg-leaf-600' : 'bg-gray-300')} />}
              <button
                type="button"
                onClick={() => clickable && onGo(step.id)}
                disabled={!clickable}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-2 h-9 pl-1 pr-3 rounded-full text-sm font-medium transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100',
                  active && 'bg-leaf-700 text-white',
                  !active && done && 'text-leaf-800 hover:bg-leaf-50',
                  !active && !done && (clickable ? 'text-gray-700 hover:bg-gray-100' : 'text-gray-400 cursor-default'),
                )}
              >
                <span className={cn(
                  'grid place-items-center w-7 h-7 rounded-full text-xs font-bold tabular-nums',
                  active ? 'bg-white text-leaf-800' : done ? 'bg-leaf-100 text-leaf-800' : 'bg-gray-100 text-gray-500',
                )}>
                  {done ? <Check className="w-3.5 h-3.5" aria-hidden /> : i + 1}
                </span>
                {step.label}
                {done && <span className="sr-only">(concluída)</span>}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
