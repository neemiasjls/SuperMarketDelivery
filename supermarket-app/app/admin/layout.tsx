import type { Metadata } from 'next'
import { AdminShell } from '@/components/admin/AdminShell'

// Sem título próprio: a página é servida a qualquer sessão (o papel é conferido no
// cliente e na API), e um título "Painel" revelaria que a área existe.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>
}
