// Esqueleto exibido enquanto a página busca o catálogo.
export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8" role="status" aria-label="Carregando">
      <div className="h-9 w-64 max-w-full rounded-xl bg-gray-200/70 motion-safe:animate-pulse mb-3" />
      <div className="h-4 w-40 rounded-lg bg-gray-200/70 motion-safe:animate-pulse mb-8" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-200/70 overflow-hidden">
            <div className="h-36 bg-gray-100 motion-safe:animate-pulse" />
            <div className="p-3 space-y-2">
              <div className="h-3 w-1/3 rounded bg-gray-200/70" />
              <div className="h-3 w-5/6 rounded bg-gray-200/70" />
              <div className="h-6 w-1/2 rounded bg-gray-200/70 mt-4" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Carregando produtos…</span>
    </div>
  )
}
