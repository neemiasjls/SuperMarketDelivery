'use client'
import { useRef, useState } from 'react'
import { Loader2, MapPin, Plus } from 'lucide-react'
import type { Address } from '@/types'
import { api, ApiError } from '@/lib/api'
import { cn } from '@/lib/utils'
import {
  addressToValues, alertCls, emptyAddress, primaryBtnCls, secondaryBtnCls, validateAddress, valuesToAddress,
  type AddressValues, type FieldErrors,
} from '@/lib/checkout-forms'
import { useAuthStore } from '@/store/authStore'
import { AddressFields, AddressText } from '@/components/account/AddressFields'
import { Dialog } from '@/components/account/Dialog'

const MAX_ADDRESSES = 10

// Editor aberto: 'novo' para cadastrar, ou o id do endereço em edição.
type Editing = { id: 'novo' | string; values: AddressValues; isDefault: boolean } | null

export function AddressBook() {
  const addresses = useAuthStore(s => s.addresses)
  const refresh = useAuthStore(s => s.refresh)
  const [editing, setEditing] = useState<Editing>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState<Address | null>(null)
  const [removeBusy, setRemoveBusy] = useState(false)
  const [removeError, setRemoveError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [listError, setListError] = useState('')
  const [notice, setNotice] = useState('')
  const lock = useRef(false)

  function open(next: Editing) {
    setEditing(next)
    setErrors({})
    setFormError('')
    setNotice('')
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!editing || lock.current) return
    const local = validateAddress(editing.values)
    setErrors(local)
    if (Object.keys(local).length) {
      setFormError('Confira os campos destacados.')
      return
    }
    lock.current = true
    setSaving(true)
    setFormError('')
    try {
      const body = { ...valuesToAddress(editing.values), isDefault: editing.isDefault }
      if (editing.id === 'novo') await api.addresses.create(body)
      else await api.addresses.update(editing.id, body)
      await refresh()
      setNotice(editing.id === 'novo' ? 'Endereço adicionado.' : 'Endereço atualizado.')
      setEditing(null)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields)
        setFormError(err.message)
      } else {
        setFormError('Não foi possível salvar o endereço. Tente de novo.')
      }
    } finally {
      lock.current = false
      setSaving(false)
    }
  }

  async function makeDefault(addr: Address) {
    if (lock.current) return
    lock.current = true
    setBusyId(addr.id)
    setListError('')
    try {
      await api.addresses.update(addr.id, { isDefault: true })
      await refresh()
      setNotice(`${addr.label} agora é o endereço padrão.`)
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : 'Não foi possível alterar o endereço padrão.')
    } finally {
      lock.current = false
      setBusyId(null)
    }
  }

  async function remove() {
    if (!removing || lock.current) return
    lock.current = true
    setRemoveBusy(true)
    setRemoveError('')
    try {
      await api.addresses.remove(removing.id)
      await refresh()
      if (editing?.id === removing.id) setEditing(null)
      setNotice('Endereço removido.')
      setRemoving(null)
    } catch (err) {
      setRemoveError(err instanceof ApiError ? err.message : 'Não foi possível remover. Tente de novo.')
    } finally {
      lock.current = false
      setRemoveBusy(false)
    }
  }

  const canAdd = addresses.length < MAX_ADDRESSES

  return (
    <section aria-labelledby="enderecos-titulo" className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/70">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 id="enderecos-titulo" className="text-lg font-bold text-ink">Endereços de entrega</h2>
        {canAdd && editing?.id !== 'novo' && (
          <button type="button" onClick={() => open({ id: 'novo', values: emptyAddress, isDefault: addresses.length === 0 })}
            className={cn(secondaryBtnCls, 'h-10')}>
            <Plus className="w-4 h-4" /> Adicionar endereço
          </button>
        )}
      </div>

      <p role="status" className={notice ? 'mb-4 text-sm text-leaf-700' : 'sr-only'}>{notice}</p>
      {listError && <p role="alert" className={cn(alertCls, 'mb-4')}>{listError}</p>}

      {editing?.id === 'novo' && (
        <AddressEditor title="Novo endereço" editing={editing} errors={errors} error={formError} saving={saving}
          onChange={setEditing} onSubmit={save} onCancel={() => setEditing(null)} />
      )}

      {addresses.length === 0 && editing?.id !== 'novo' ? (
        <div className="text-center py-8">
          <MapPin className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-600">Nenhum endereço salvo ainda.</p>
          <p className="text-sm text-gray-500">Adicione um para agilizar o checkout das próximas compras.</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {addresses.map(addr => (
            <li key={addr.id} className="rounded-2xl border border-gray-200 p-4">
              {editing?.id === addr.id ? (
                <AddressEditor title={`Editar ${addr.label}`} editing={editing} errors={errors} error={formError}
                  saving={saving} onChange={setEditing} onSubmit={save} onCancel={() => setEditing(null)} />
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-1 text-sm">
                    <span className="font-semibold text-ink">{addr.label}</span>
                    {addr.isDefault && <span className="text-xs font-medium text-leaf-800 bg-leaf-100 px-2 py-0.5 rounded-full">Padrão</span>}
                  </div>
                  <p className="text-sm text-ink"><AddressText address={addr} /></p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    <button type="button" onClick={() => open({ id: addr.id, values: addressToValues(addr), isDefault: addr.isDefault })}
                      className="h-8 px-3 rounded-lg text-sm font-medium text-leaf-700 hover:bg-leaf-50">
                      Editar<span className="sr-only"> {addr.label}</span>
                    </button>
                    {!addr.isDefault && (
                      <button type="button" onClick={() => makeDefault(addr)} disabled={busyId === addr.id}
                        className="h-8 px-3 rounded-lg text-sm font-medium text-leaf-700 hover:bg-leaf-50 inline-flex items-center gap-1.5 disabled:opacity-60">
                        {busyId === addr.id && <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />}
                        Usar como padrão<span className="sr-only"> ({addr.label})</span>
                      </button>
                    )}
                    <button type="button" onClick={() => { setRemoveError(''); setRemoving(addr) }}
                      className="h-8 px-3 rounded-lg text-sm font-medium text-tomato-700 hover:bg-tomato-50">
                      Remover<span className="sr-only"> {addr.label}</span>
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {!canAdd && <p className="mt-4 text-xs text-gray-500">Você chegou ao limite de {MAX_ADDRESSES} endereços. Remova um para adicionar outro.</p>}

      {removing && (
        <Dialog
          title="Remover este endereço?"
          description={<p>{removing.label}: {removing.street}, {removing.number}. Pedidos já feitos não mudam.</p>}
          confirmLabel="Remover endereço"
          cancelLabel="Manter"
          tone="danger"
          busy={removeBusy}
          error={removeError}
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </section>
  )
}

function AddressEditor({ title, editing, errors, error, saving, onChange, onSubmit, onCancel }: {
  title: string
  editing: NonNullable<Editing>
  errors: FieldErrors
  error: string
  saving: boolean
  onChange: (e: NonNullable<Editing>) => void
  onSubmit: (e: React.FormEvent) => void
  onCancel: () => void
}) {
  return (
    <form onSubmit={onSubmit} noValidate aria-label={title} className="mb-4">
      <h3 className="font-semibold text-ink mb-3 font-sans text-base">{title}</h3>
      <AddressFields values={editing.values} errors={errors} onChange={values => onChange({ ...editing, values })} />
      <label className="mt-4 flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer min-h-8">
        <input type="checkbox" checked={editing.isDefault} onChange={e => onChange({ ...editing, isDefault: e.target.checked })}
          className="w-4 h-4 accent-leaf-700" />
        Usar como endereço padrão
      </label>
      {error && <p role="alert" className={cn(alertCls, 'mt-4')}>{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" disabled={saving} className={cn(primaryBtnCls, 'h-11')}>
          {saving && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" />}
          Salvar endereço
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className={secondaryBtnCls}>Cancelar</button>
      </div>
    </form>
  )
}
