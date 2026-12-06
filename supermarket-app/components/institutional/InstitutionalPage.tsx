import type { ReactNode } from 'react'

interface InstitutionalPageProps {
  title: string
  intro: string
  children: ReactNode
}

// Estrutura comum das páginas institucionais: título, texto de abertura e conteúdo em coluna de leitura.
export function InstitutionalPage({ title, intro, children }: InstitutionalPageProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-leaf-50/70 rounded-3xl px-6 py-8 md:px-10 md:py-10 mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold text-ink">{title}</h1>
        <p className="mt-2 text-lg text-gray-600 max-w-[60ch]">{intro}</p>
      </div>
      <div className="max-w-3xl space-y-10">{children}</div>
    </div>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-bold text-ink mb-3">{title}</h2>
      <div className="space-y-3 text-gray-700 leading-relaxed">{children}</div>
    </section>
  )
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="bg-yolk-300/40 text-leaf-900 rounded-2xl px-5 py-4 text-sm leading-relaxed">
      {children}
    </p>
  )
}
