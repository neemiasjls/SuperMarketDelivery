'use client'
import { Loader2, RefreshCw } from 'lucide-react'
import type { DeliveryDay } from '@/types'
import { cn } from '@/lib/utils'
import { alertCls, primaryBtnCls, secondaryBtnCls } from '@/lib/checkout-forms'

export interface DeliveryChoice {
  date: string
  windowId: string
}

export function DeliveryStep({
  days, loading, loadError, onRetry, day, onDay, choice, onChoose, error, onBack, onContinue,
}: {
  days: DeliveryDay[]
  loading: boolean
  loadError: string
  onRetry: () => void
  day: string
  onDay: (date: string) => void
  choice: DeliveryChoice | null
  onChoose: (choice: DeliveryChoice) => void
  error: string
  onBack: () => void
  onContinue: () => void
}) {
  const current = days.find(d => d.date === day) ?? days[0]
  const anyAvailable = current?.windows.some(w => w.available)

  return (
    <section aria-labelledby="etapa-entrega" className="bg-white rounded-3xl border border-gray-200/70 p-5 sm:p-6">
      <h2 id="etapa-entrega" className="text-xl font-bold text-ink mb-1">Quando você quer receber?</h2>
      <p className="text-sm text-gray-500 mb-5">Escolha o dia e uma janela de entrega de duas horas.</p>

      {loading ? (
        <p role="status" className="flex items-center gap-2 text-sm text-gray-500 py-6">
          <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" /> Carregando horários…
        </p>
      ) : loadError ? (
        <div className="py-2">
          <p role="alert" className={alertCls}>{loadError}</p>
          <button type="button" onClick={onRetry} className={cn(secondaryBtnCls, 'mt-3')}>
            <RefreshCw className="w-4 h-4" /> Tentar de novo
          </button>
        </div>
      ) : !days.length ? (
        <p className="text-sm text-gray-600 py-4">Não há horários de entrega abertos agora. Tente mais tarde.</p>
      ) : (
        <>
          <div role="group" aria-label="Dia da entrega" className="flex gap-2 overflow-x-auto pb-1 mb-4">
            {days.map(d => {
              const active = d.date === current?.date
              const free = d.windows.filter(w => w.available).length
              return (
                <button key={d.date} type="button" onClick={() => onDay(d.date)} aria-pressed={active}
                  className={cn(
                    'flex-shrink-0 min-w-[6.5rem] px-4 py-2.5 rounded-2xl border text-left transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100',
                    active ? 'border-leaf-600 bg-leaf-700 text-white' : 'border-gray-200 hover:border-gray-300 text-ink',
                  )}>
                  <span className="block text-sm font-semibold first-letter:uppercase">{d.label}</span>
                  <span className={cn('block text-xs', active ? 'text-leaf-100' : 'text-gray-500')}>
                    {free ? `${free} ${free === 1 ? 'horário' : 'horários'}` : 'Sem horários'}
                  </span>
                </button>
              )
            })}
          </div>

          {current && (
            <fieldset>
              <legend className="sr-only">Janela de entrega para {current.label}</legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {current.windows.map(w => {
                  const checked = choice?.date === current.date && choice.windowId === w.id
                  return (
                    <label key={w.id}
                      className={cn(
                        'flex items-center gap-2.5 h-12 px-3.5 rounded-xl border text-sm transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-leaf-100',
                        !w.available && 'border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed',
                        w.available && (checked ? 'border-leaf-600 bg-leaf-50/60 text-ink font-semibold cursor-pointer' : 'border-gray-200 hover:border-gray-300 text-ink cursor-pointer'),
                      )}>
                      <input type="radio" name="janela" value={w.id} checked={checked} disabled={!w.available}
                        onChange={() => onChoose({ date: current.date, windowId: w.id })}
                        className="w-4 h-4 accent-leaf-700" />
                      <span>
                        {w.label}
                        {!w.available && <span className="block text-[11px] font-normal">Indisponível</span>}
                      </span>
                    </label>
                  )
                })}
              </div>
              {!anyAvailable && (
                <p className="mt-3 text-sm text-gray-600">Não há mais horários livres neste dia. Escolha outro dia.</p>
              )}
            </fieldset>
          )}
        </>
      )}

      {error && <p role="alert" className={cn(alertCls, 'mt-5')}>{error}</p>}

      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
        <button type="button" onClick={onBack} className={secondaryBtnCls}>Voltar ao endereço</button>
        <button type="button" onClick={onContinue} className={primaryBtnCls}>Continuar para o pagamento</button>
      </div>
    </section>
  )
}
