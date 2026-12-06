import { Suspense } from 'react'
import { AdminProductList } from '@/components/admin/AdminProductList'
import { LoadingBlock } from '@/components/admin/ui'

export default function AdminProductsPage() {
  // A lista lê filtros da URL (useSearchParams), que pede um limite de Suspense.
  return (
    <Suspense fallback={<LoadingBlock />}>
      <AdminProductList />
    </Suspense>
  )
}
