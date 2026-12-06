import { ProductEditor } from '@/components/admin/ProductEditor'

export default async function AdminEditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ProductEditor id={id} />
}
