'use client'
import { useEffect, useId, useRef } from 'react'
import { X, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DialogProps {
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
  confirmLabel: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
  busy?: boolean
  error?: string
  // Desabilita o botão de confirmar (ex.: falta preencher a senha).
  confirmDisabled?: boolean
  onConfirm: () => void
  onClose: () => void
}

// Diálogo de confirmação: foco preso dentro dele, Esc fecha e o foco volta para
// quem abriu.
export function Dialog({
  title, description, children, confirmLabel, cancelLabel = 'Voltar', tone = 'primary',
  busy = false, error, confirmDisabled = false, onConfirm, onClose,
}: DialogProps) {
  const titleId = useId()
  const descId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  const busyRef = useRef(busy)

  useEffect(() => {
    closeRef.current = onClose
    busyRef.current = busy
  })

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    const first = panel?.querySelector<HTMLElement>('input, textarea, select')
    ;(first ?? panel?.querySelector<HTMLElement>('[data-autofocus]'))?.focus()
    document.body.style.overflow = 'hidden'

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (!busyRef.current) closeRef.current()
        return
      }
      if (e.key !== 'Tab' || !panel) return
      const focusable = [...panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea, select, a[href]',
      )]
      if (!focusable.length) return
      const firstEl = focusable[0]
      const lastEl = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus() }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [])

  return (
    <>
      <div aria-hidden className="fixed inset-0 bg-leaf-900/50 z-[60] backdrop-blur-[2px]" onClick={() => !busy && onClose()} />
      <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 pointer-events-none">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-md p-6 pointer-events-auto relative max-h-[92vh] overflow-y-auto"
        >
          <button type="button" onClick={onClose} disabled={busy} aria-label="Fechar"
            className="absolute top-4 right-4 w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
          <h2 id={titleId} className="text-xl font-bold text-ink pr-10">{title}</h2>
          {description && <div id={descId} className="mt-2 text-sm text-gray-600 space-y-2">{description}</div>}
          {children && <div className="mt-4">{children}</div>}
          {error && <p role="alert" className="mt-4 text-sm text-tomato-700 bg-tomato-50 border border-tomato-100 rounded-xl px-3.5 py-2.5">{error}</p>}
          <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} data-autofocus
              className="h-11 px-5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors focus:outline-none focus:ring-4 focus:ring-leaf-100">
              {cancelLabel}
            </button>
            <button type="button" onClick={onConfirm} disabled={busy || confirmDisabled}
              className={cn(
                'h-11 px-5 rounded-xl text-white font-semibold transition-colors inline-flex items-center justify-center gap-2 focus:outline-none focus:ring-4 disabled:opacity-60 disabled:cursor-not-allowed',
                tone === 'danger'
                  ? 'bg-tomato-600 hover:bg-tomato-700 focus:ring-tomato-100'
                  : 'bg-leaf-700 hover:bg-leaf-800 focus:ring-leaf-100',
              )}>
              {busy && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
