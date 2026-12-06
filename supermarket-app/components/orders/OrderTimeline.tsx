import { Check } from 'lucide-react'
import type { Order, OrderStatus } from '@/types'
import { cn } from '@/lib/utils'
import { ORDER_STATUS_LABELS } from '@/lib/shop'
import { formatDateTime } from '@/lib/checkout-forms'

const FLOW: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'delivering', 'delivered']

// Linha do tempo: o que já aconteceu (order.events) e, se o pedido está em
// andamento, as próximas etapas em cinza.
export function OrderTimeline({ order }: { order: Order }) {
  const events = [...order.events].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const last = events[events.length - 1]?.status ?? order.status
  const terminal = order.status === 'delivered' || order.status === 'cancelled'
  const nextSteps = terminal ? [] : FLOW.slice(FLOW.indexOf(last) + 1)

  return (
    <ol className="relative space-y-0">
      {events.map((event, i) => {
        const isLast = i === events.length - 1 && nextSteps.length === 0
        const cancelled = event.status === 'cancelled'
        return (
          <li key={`${event.status}-${event.createdAt}`} className="relative flex gap-3 pb-5">
            {!isLast && <span aria-hidden className="absolute left-[11px] top-6 bottom-0 w-0.5 bg-leaf-200" />}
            <span className={cn(
              'relative z-10 grid place-items-center w-6 h-6 rounded-full flex-shrink-0',
              cancelled ? 'bg-tomato-600 text-white' : 'bg-leaf-700 text-white',
            )}>
              <Check className="w-3.5 h-3.5" aria-hidden />
            </span>
            <div className="text-sm -mt-0.5">
              <p className={cn('font-semibold', cancelled ? 'text-tomato-700' : 'text-ink')}>
                {ORDER_STATUS_LABELS[event.status] ?? event.status}
              </p>
              {event.note && <p className="text-gray-600">{event.note}</p>}
              <p className="text-xs text-gray-500 tabular-nums">
                <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
              </p>
            </div>
          </li>
        )
      })}
      {nextSteps.map((status, i) => (
        <li key={status} className="relative flex gap-3 pb-5 last:pb-0">
          {i < nextSteps.length - 1 && <span aria-hidden className="absolute left-[11px] top-6 bottom-0 w-0.5 bg-gray-200" />}
          <span className="relative z-10 w-6 h-6 rounded-full border-2 border-gray-300 bg-white flex-shrink-0" aria-hidden />
          <p className="text-sm text-gray-500 -mt-0.5">
            {ORDER_STATUS_LABELS[status]}
            <span className="sr-only"> (ainda não aconteceu)</span>
          </p>
        </li>
      ))}
    </ol>
  )
}
