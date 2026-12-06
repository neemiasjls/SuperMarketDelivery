import { Suspense } from 'react'
import { AdminOrderList } from '@/components/admin/AdminOrderList'
import { LoadingBlock } from '@/components/admin/ui'

export default function AdminOrdersPage() {
  // A lista lê filtros da URL (useSearchParams), que pede um limite de Suspense.
  return (
    <Suspense fallback={<LoadingBlock />}>
      <AdminOrderList />
    </Suspense>
  )
}
