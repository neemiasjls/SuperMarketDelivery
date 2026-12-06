'use client'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Download } from 'lucide-react'
import { api, ApiError } from '@/lib/api'
import { cn } from '@/lib/utils'
import { secondaryBtnCls } from '@/lib/checkout-forms'
import { useAuthStore } from '@/store/authStore'
import { useCartStore } from '@/store/cartStore'
import { Dialog } from '@/components/account/Dialog'
import { Field } from '@/components/account/Field'

// Direitos da LGPD: baixar os dados e excluir a conta.
export function DangerZone({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter()
  const clearCart = useCartStore(s => s.clearCart)
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)

  function close() {
    setOpen(false)
    setPassword('')
    setFieldError('')
    setError('')
  }

  async function confirmDelete() {
    if (lock.current || !password) return
    lock.current = true
    setBusy(true)
    setError('')
    setFieldError('')
    try {
      await api.auth.deleteAccount(password)
      // A sessão já foi encerrada no servidor: limpa o que a página guarda e sai.
      useAuthStore.setState({ user: null, addresses: [] })
      clearCart()
      router.replace('/')
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldError(err.fields.password ?? '')
        // 409: há pedido em andamento.
        setError(err.message)
      } else {
        setError('Não foi possível excluir a conta. Tente de novo.')
      }
      lock.current = false
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="privacidade-titulo" className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/70">
      <h2 id="privacidade-titulo" className="text-lg font-bold text-ink mb-1">Privacidade e dados</h2>
      <p className="text-sm text-gray-500 mb-4">Baixe uma cópia do que a loja guarda sobre você ou exclua sua conta.</p>
      <div className="flex flex-wrap gap-3">
        <a href={api.auth.exportUrl} download className={secondaryBtnCls}>
          <Download className="w-4 h-4" /> Baixar meus dados
        </a>
        {!isAdmin && (
          <button type="button" onClick={() => setOpen(true)}
            className="h-11 px-5 rounded-xl border border-tomato-200 text-tomato-700 font-medium hover:bg-tomato-50 transition-colors focus:outline-none focus:ring-4 focus:ring-tomato-100">
            Excluir minha conta
          </button>
        )}
      </div>

      {open && (
        <Dialog
          title="Excluir sua conta?"
          description={
            <>
              <p>Seus dados, endereços e o histórico de pedidos serão apagados. Isso não pode ser desfeito.</p>
              <p>Se tiver pedido em andamento, aguarde a entrega ou cancele antes.</p>
            </>
          }
          confirmLabel="Excluir conta"
          cancelLabel="Manter conta"
          tone="danger"
          busy={busy}
          error={error}
          confirmDisabled={!password}
          onConfirm={confirmDelete}
          onClose={close}
        >
          <form onSubmit={e => { e.preventDefault(); void confirmDelete() }}>
            <Field label="Digite sua senha para confirmar" type="password" value={password}
              onValueChange={v => { setPassword(v); setFieldError('') }} error={fieldError}
              autoComplete="current-password" maxLength={128} className={cn('w-full')} />
          </form>
        </Dialog>
      )}
    </section>
  )
}
