import type { Metadata } from 'next'
import { Bricolage_Grotesque, Figtree } from 'next/font/google'
import './globals.css'
import { Header } from '@/components/layout/Header'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { CartSidebar } from '@/components/layout/CartSidebar'
import { AuthModals } from '@/components/auth/AuthModals'
import { ToastContainer } from '@/components/ui/Toast'
import { WhatsAppFloat } from '@/components/ui/WhatsAppFloat'
import { BackToTop } from '@/components/ui/BackToTop'

// Bricolage Grotesque: títulos e preços — tem o peso de cartaz de feira.
// Figtree: textos de interface, legível em tamanhos pequenos.
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display-face' })
const body    = Figtree({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = {
  title: 'Supermercado — Vila Aurora/SP',
  description: 'Desde 1995, servindo bem, para servir sempre. Compre online com entrega em Vila Aurora e região. Hortifruti, açougue, bebidas e muito mais.',
  keywords: 'supermercado, vila aurora, delivery, hortifruti, açougue, ofertas, supermercado online',
  openGraph: {
    title: 'Supermercado — Vila Aurora/SP',
    description: 'Desde 1995, os melhores preços da cidade.',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased bg-paper font-sans">
        <div className="sticky top-0 z-50">
          <Header />
          <Navbar />
        </div>
        <main className="flex-1">
          {children}
        </main>
        <Footer />

        {/* Overlays & global UI */}
        <CartSidebar />
        <AuthModals />

        {/* UX layer */}
        <ToastContainer />
        <WhatsAppFloat />
        <BackToTop />
      </body>
    </html>
  )
}
