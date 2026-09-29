'use client'
import { useToastStore, Toast } from '@/store/toastStore'
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'
import { useEffect, useState } from 'react'

function ToastItem({ toast }: { toast: Toast }) {
  const { removeToast } = useToastStore()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Tiny delay so CSS transition fires
    const t1 = setTimeout(() => setVisible(true), 20)
    // Start fade-out before store removes it
    const t2 = setTimeout(() => setVisible(false), 2800)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  const styles: Record<Toast['type'], string> = {
    success: 'bg-leaf-900 text-white',
    info:    'bg-leaf-900 text-white',
    error:   'bg-tomato-700 text-white',
  }
  const icons: Record<Toast['type'], React.ReactNode> = {
    success: <CheckCircle className="w-4 h-4 text-yolk-300 flex-shrink-0" />,
    info:    <Info className="w-4 h-4 text-leaf-200 flex-shrink-0" />,
    error:   <AlertCircle className="w-4 h-4 text-tomato-100 flex-shrink-0" />,
  }

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`
        flex items-center gap-2.5 pl-4 pr-2 py-2.5 rounded-2xl shadow-[0_16px_32px_-12px_rgba(19,56,39,0.5)]
        pointer-events-auto transition-all duration-300 w-full
        ${styles[toast.type]}
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}
      `}
    >
      {icons[toast.type]}
      <p className="text-sm font-medium flex-1 leading-tight">{toast.message}</p>
      <button
        onClick={() => removeToast(toast.id)}
        className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0"
        aria-label="Fechar notificação"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export function ToastContainer() {
  const { toasts } = useToastStore()
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-2 pointer-events-none w-[calc(100%-2rem)] max-w-sm"
    >
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  )
}
