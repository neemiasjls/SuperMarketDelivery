import { CheckCircle, Clock, Package, Truck, XCircle } from 'lucide-react'
import type { OrderStatus } from '@/types'
import { cn } from '@/lib/utils'
import { ORDER_STATUS_LABELS } from '@/lib/shop'

const STYLES: Record<OrderStatus, { cls: string; icon: React.ReactNode }> = {
  pending: { cls: 'bg-yolk-100 text-ink', icon: <Clock className="w-3.5 h-3.5" /> },
  confirmed: { cls: 'bg-leaf-50 text-leaf-800', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  preparing: { cls: 'bg-leaf-50 text-leaf-800', icon: <Package className="w-3.5 h-3.5" /> },
  delivering: { cls: 'bg-leaf-700 text-white', icon: <Truck className="w-3.5 h-3.5" /> },
  delivered: { cls: 'bg-gray-100 text-gray-700', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  cancelled: { cls: 'bg-tomato-50 text-tomato-700', icon: <XCircle className="w-3.5 h-3.5" /> },
}

export const ACTIVE_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'delivering']

export function isActiveStatus(status: OrderStatus): boolean {
  return ACTIVE_STATUSES.includes(status)
}

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const style = STYLES[status] ?? STYLES.pending
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold', style.cls, className)}>
      {style.icon}
      {ORDER_STATUS_LABELS[status] ?? status}
    </span>
  )
}
