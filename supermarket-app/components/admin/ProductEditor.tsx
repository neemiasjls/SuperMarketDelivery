'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ChevronLeft, ImageOff, Loader2 } from 'lucide-react'
import { api, ApiError, type AdminProductInput } from '@/lib/api'
import { departments } from '@/data/departments'
import { cn } from '@/lib/utils'
import { useToastStore } from '@/store/toastStore'
import type { AdminProduct } from '@/types'
import { useAdminQuery } from './hooks'
import { errorMessage, isAllowedImage, moneyInput, parseMoney, parseStock, toSlug } from './format'
import { ErrorBlock, Field, LoadingBlock, buttonPrimary, buttonSecondary, card, describedBy, inputBase } from './ui'

// O formulário guarda tudo como texto; a conversão acontece ao validar.
interface FormState {
  name: string
  slug: string
  description: string
  price: string
  originalPrice: string
  unit: string
  weight: string
  image: string
  departmentSlug: string
  categorySlug: string
  brand: string
  tags: string
  stock: string
  isOffer: boolean
  isBestSeller: boolean
  isFeatured: boolean
  active: boolean
}

type Errors = Partial<Record<keyof FormState, string>>

const EMPTY: FormState = {
  name: '', slug: '', description: '', price: '', originalPrice: '', unit: 'un', weight: '', image: '',
  departmentSlug: '', categorySlug: '', brand: '', tags: '', stock: '0',
  isOffer: false, isBestSeller: false, isFeatured: false, active: true,
}

function fromProduct(p: AdminProduct): FormState {
  return {
    name: p.name, slug: p.slug, description: p.description,
    price: moneyInput(p.price), originalPrice: moneyInput(p.originalPrice),
    unit: p.unit, weight: p.weight ?? '', image: p.image,
    departmentSlug: p.departmentSlug, categorySlug: p.categorySlug,
    brand: p.brand ?? '', tags: p.tags.join(', '), stock: String(p.stock),
    isOffer: p.isOffer, isBestSeller: p.isBestSeller, isFeatured: p.isFeatured, active: p.active,
  }
}

// Mesmo tratamento do backend (lib/http.ts `clean`): sem < >, espaços colapsados.
function clean(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim()
}

function parseTags(text: string): string[] {
  const seen = new Set<string>()
  for (const raw of text.split(',')) {
    const tag = clean(raw).toLowerCase()
    if (tag) seen.add(tag)
  }
  return [...seen]
}

interface DeptOption { slug: string; name: string; categories: { slug: string; name: string }[] }

// Departamentos do site; se o produto usa um departamento/categoria fora da lista,
// ele entra como opção para não se perder ao salvar.
function departmentOptions(product?: AdminProduct): DeptOption[] {
  const list: DeptOption[] = departments.map(d => ({
    slug: d.slug, name: d.name, categories: d.categories.map(c => ({ slug: c.slug, name: c.name })),
  }))
  if (!product) return list
  let dept = list.find(d => d.slug === product.departmentSlug)
  if (!dept) {
    dept = { slug: product.departmentSlug, name: product.department, categories: [] }
    list.push(dept)
  }
  if (!dept.categories.some(c => c.slug === product.categorySlug)) {
    dept.categories.push({ slug: product.categorySlug, name: product.category })
  }
  return list
}

function validate(form: FormState, options: DeptOption[]): { errors: Errors; body?: AdminProductInput } {
  const errors: Errors = {}
  const name = clean(form.name)
  const description = clean(form.description)
  const unit = clean(form.unit)
  const weight = clean(form.weight)
  const brand = clean(form.brand)
  const slug = form.slug.trim()
  const image = form.image.trim()

  if (name.length < 2 || name.length > 120) errors.name = 'Use de 2 a 120 caracteres.'
  if (!slug) errors.slug = 'Informe o endereço do produto.'
  else if (slug.length > 80) errors.slug = 'Use até 80 caracteres.'
  else if (!/^[a-z0-9-]+$/.test(slug)) errors.slug = 'Use letras minúsculas, números e hífen.'
  if (description.length < 2 || description.length > 1000) errors.description = 'Use de 2 a 1.000 caracteres.'

  const price = parseMoney(form.price)
  if (price === null) errors.price = 'Informe um valor como 12,90.'
  else if (price <= 0 || price > 100_000) errors.price = 'Use um valor entre R$ 0,01 e R$ 100.000,00.'

  let originalPrice: number | null = null
  if (form.originalPrice.trim()) {
    originalPrice = parseMoney(form.originalPrice)
    if (originalPrice === null) errors.originalPrice = 'Informe um valor como 15,90 ou deixe em branco.'
    else if (originalPrice <= 0 || originalPrice > 100_000) errors.originalPrice = 'Use um valor entre R$ 0,01 e R$ 100.000,00.'
    else if (price !== null && originalPrice <= price) errors.originalPrice = 'Precisa ser maior que o preço.'
  }

  if (!unit) errors.unit = 'Informe a unidade (ex.: un, kg, pacote).'
  else if (unit.length > 20) errors.unit = 'Use até 20 caracteres.'
  if (weight.length > 30) errors.weight = 'Use até 30 caracteres.'
  if (brand.length > 60) errors.brand = 'Use até 60 caracteres.'

  if (!image) errors.image = 'Informe a imagem do produto.'
  else if (image.length > 500 || !isAllowedImage(image)) {
    errors.image = 'Use um endereço https://images.unsplash.com/... ou um caminho do site começando com /.'
  }

  const dept = options.find(d => d.slug === form.departmentSlug)
  const category = dept?.categories.find(c => c.slug === form.categorySlug)
  if (!dept) errors.departmentSlug = 'Escolha o departamento.'
  if (!category) errors.categorySlug = 'Escolha a categoria.'

  const stock = parseStock(form.stock)
  if (stock === null || stock > 100_000) errors.stock = 'Use um número inteiro de 0 a 100.000.'

  const tags = parseTags(form.tags)
  if (tags.length > 15) errors.tags = 'Use até 15 etiquetas.'
  else if (tags.some(t => t.length > 30)) errors.tags = 'Cada etiqueta pode ter até 30 caracteres.'

  if (Object.keys(errors).length > 0 || !dept || !category || price === null || stock === null) return { errors }

  return {
    errors,
    body: {
      slug, name, description, price, originalPrice, unit,
      weight: weight || null, image,
      category: category.name, categorySlug: category.slug,
      department: dept.name, departmentSlug: dept.slug,
      isOffer: form.isOffer, isBestSeller: form.isBestSeller, isFeatured: form.isFeatured,
      stock, brand: brand || null, tags, active: form.active,
    },
  }
}

export function ProductEditor({ id }: { id?: string }) {
  const { data, error, loading, reload, setData } = useAdminQuery(
    `product:${id ?? 'new'}`,
    () => (id ? api.admin.products.get(id).then(r => r.product) : Promise.resolve(null)),
  )

  return (
    <div>
      <Link href="/admin/produtos" className="inline-flex items-center gap-1 min-h-8 text-sm font-semibold text-leaf-700 hover:underline">
        <ChevronLeft className="w-4 h-4" aria-hidden /> Produtos
      </Link>
      <h1 className="font-display text-2xl md:text-3xl font-extrabold text-ink mb-5">
        {id ? (data ? data.name : 'Editar produto') : 'Novo produto'}
      </h1>
      {loading && <LoadingBlock label="Carregando produto..." />}
      {!loading && error && !data && id && <ErrorBlock message={error} onRetry={reload} />}
      {!loading && (data || !id) && (
        // key: ao salvar, o formulário recomeça com o que o servidor gravou.
        <ProductForm key={data?.updatedAt ?? 'new'} product={data ?? undefined} onSaved={p => setData(p)} />
      )}
    </div>
  )
}

function ProductForm({ product, onSaved }: { product?: AdminProduct; onSaved: (p: AdminProduct) => void }) {
  const router = useRouter()
  const addToast = useToastStore(s => s.addToast)
  const [form, setForm] = useState<FormState>(() => (product ? fromProduct(product) : EMPTY))
  // Em produto novo o slug acompanha o nome até a pessoa editá-lo à mão.
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [options] = useState(() => departmentOptions(product))

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(prev => {
      const next = { ...prev, [key]: value }
      if (key === 'name' && !slugTouched) next.slug = toSlug(String(value))
      if (key === 'departmentSlug') next.categorySlug = ''
      return next
    })
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }))
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (saving) return
    const { errors: found, body } = validate(form, options)
    setErrors(found)
    if (!body) {
      setFormError('Confira os campos destacados.')
      focusFirstError(found)
      return
    }
    setFormError('')
    setSaving(true)
    try {
      if (product) {
        const { product: updated } = await api.admin.products.update(product.id, body)
        addToast('Produto salvo.', 'success')
        onSaved(updated)
      } else {
        const { product: created } = await api.admin.products.create(body)
        addToast('Produto cadastrado.', 'success')
        router.replace(`/admin/produtos/${created.id}`)
      }
    } catch (err) {
      const fields = err instanceof ApiError ? serverFieldErrors(err.fields) : {}
      setErrors(fields)
      setFormError(errorMessage(err))
      addToast(errorMessage(err), 'error')
      focusFirstError(fields)
    } finally {
      setSaving(false)
    }
  }

  const dept = options.find(d => d.slug === form.departmentSlug)
  const imageOk = isAllowedImage(form.image.trim())

  function textInput(key: keyof FormState, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hasHint = false) {
    const id = `product-${key}`
    return (
      <input
        id={id}
        value={String(form[key])}
        onChange={e => set(key, e.target.value as FormState[typeof key])}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={describedBy(id, errors[key], hasHint)}
        className={cn(inputBase, errors[key] && 'border-tomato-400')}
        {...props}
      />
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <section className={cn(card, 'p-5 grid sm:grid-cols-2 gap-4')} aria-label="Identificação">
          <Field id="product-name" label="Nome" error={errors.name} className="sm:col-span-2">
            {textInput('name', { maxLength: 120, autoComplete: 'off' })}
          </Field>
          <Field
            id="product-slug"
            label="Endereço (slug)"
            error={errors.slug}
            hint={`Fica em /produto/${form.slug || '...'}`}
            className="sm:col-span-2"
          >
            <input
              id="product-slug"
              value={form.slug}
              onChange={e => { setSlugTouched(true); set('slug', e.target.value.toLowerCase()) }}
              maxLength={80}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={describedBy('product-slug', errors.slug, true)}
              className={cn(inputBase, 'font-mono', errors.slug && 'border-tomato-400')}
            />
          </Field>
          <Field id="product-description" label="Descrição" error={errors.description} className="sm:col-span-2">
            <textarea
              id="product-description"
              value={form.description}
              onChange={e => set('description', e.target.value)}
              maxLength={1000}
              rows={4}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={describedBy('product-description', errors.description)}
              className={cn(inputBase, 'py-2 resize-y', errors.description && 'border-tomato-400')}
            />
          </Field>
          <Field id="product-brand" label="Marca (opcional)" error={errors.brand}>
            {textInput('brand', { maxLength: 60 })}
          </Field>
          <Field id="product-tags" label="Etiquetas (opcional)" error={errors.tags} hint="Separe por vírgula. Até 15.">
            {textInput('tags', { placeholder: 'orgânico, sem glúten' }, true)}
          </Field>
        </section>

        <section className={cn(card, 'p-5 grid sm:grid-cols-2 gap-4')} aria-label="Preço e estoque">
          <Field id="product-price" label="Preço (R$)" error={errors.price}>
            {textInput('price', { inputMode: 'decimal', placeholder: '0,00', className: cn(inputBase, 'tabular-nums', errors.price && 'border-tomato-400') })}
          </Field>
          <Field id="product-originalPrice" label='Preço "de" (R$, opcional)' error={errors.originalPrice} hint="Preço riscado da oferta; maior que o preço.">
            {textInput('originalPrice', { inputMode: 'decimal', placeholder: '0,00', className: cn(inputBase, 'tabular-nums', errors.originalPrice && 'border-tomato-400') }, true)}
          </Field>
          <Field id="product-unit" label="Unidade" error={errors.unit} hint="Ex.: un, kg, pacote, dúzia.">
            {textInput('unit', { maxLength: 20 }, true)}
          </Field>
          <Field id="product-weight" label="Peso ou volume (opcional)" error={errors.weight} hint="Ex.: 500 g, 1 L.">
            {textInput('weight', { maxLength: 30 }, true)}
          </Field>
          <Field id="product-stock" label="Estoque" error={errors.stock}>
            {textInput('stock', { inputMode: 'numeric', className: cn(inputBase, 'tabular-nums', errors.stock && 'border-tomato-400') })}
          </Field>
        </section>

        <section className={cn(card, 'p-5 grid sm:grid-cols-2 gap-4')} aria-label="Departamento">
          <Field id="product-departmentSlug" label="Departamento" error={errors.departmentSlug}>
            <select
              id="product-departmentSlug"
              value={form.departmentSlug}
              onChange={e => set('departmentSlug', e.target.value)}
              aria-invalid={errors.departmentSlug ? true : undefined}
              aria-describedby={describedBy('product-departmentSlug', errors.departmentSlug)}
              className={cn(inputBase, errors.departmentSlug && 'border-tomato-400')}
            >
              <option value="">Escolha</option>
              {options.map(d => <option key={d.slug} value={d.slug}>{d.name}</option>)}
            </select>
          </Field>
          <Field id="product-categorySlug" label="Categoria" error={errors.categorySlug}>
            <select
              id="product-categorySlug"
              value={form.categorySlug}
              onChange={e => set('categorySlug', e.target.value)}
              disabled={!dept}
              aria-invalid={errors.categorySlug ? true : undefined}
              aria-describedby={describedBy('product-categorySlug', errors.categorySlug)}
              className={cn(inputBase, 'disabled:bg-gray-50 disabled:text-gray-400', errors.categorySlug && 'border-tomato-400')}
            >
              <option value="">{dept ? 'Escolha' : 'Escolha o departamento antes'}</option>
              {dept?.categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </Field>
        </section>
      </div>

      <div className="space-y-4">
        <section className={cn(card, 'p-5 space-y-3')} aria-label="Imagem">
          <Field id="product-image" label="Imagem (URL)" error={errors.image} hint="https://images.unsplash.com/... ou /caminho/no/site.jpg">
            {textInput('image', { maxLength: 500, spellCheck: false, autoComplete: 'off' }, true)}
          </Field>
          <ImagePreview key={form.image.trim()} src={imageOk ? form.image.trim() : ''} />
        </section>

        <fieldset className={cn(card, 'p-5 space-y-2')}>
          <legend className="sr-only">Vitrine</legend>
          <p className="font-display text-base font-bold text-ink mb-1" aria-hidden>Vitrine</p>
          <Check id="product-active" label="Ativo (aparece na loja)" checked={form.active} onChange={v => set('active', v)} />
          <Check id="product-isOffer" label="Em oferta" checked={form.isOffer} onChange={v => set('isOffer', v)} />
          <Check id="product-isBestSeller" label="Mais vendido" checked={form.isBestSeller} onChange={v => set('isBestSeller', v)} />
          <Check id="product-isFeatured" label="Destaque na página inicial" checked={form.isFeatured} onChange={v => set('isFeatured', v)} />
        </fieldset>

        <div className={cn(card, 'p-5')}>
          {formError && <p role="alert" className="mb-3 text-sm text-tomato-700">{formError}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className={cn(buttonPrimary, 'flex-1')}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
              {product ? 'Salvar alterações' : 'Cadastrar produto'}
            </button>
            <Link href="/admin/produtos" className={buttonSecondary}>Voltar</Link>
          </div>
          {product && (
            <p className="mt-3 text-xs text-gray-500">
              <Link href={`/produto/${product.slug}`} className="text-leaf-700 hover:underline" target="_blank" rel="noopener">
                Ver na loja
              </Link>
              {!product.active && ' (fora da loja, só aparece depois de ativar)'}
            </p>
          )}
        </div>
      </div>
    </form>
  )
}

// O servidor nomeia alguns campos de outro jeito (category em vez de categorySlug).
function serverFieldErrors(fields: Record<string, string>): Errors {
  const alias: Record<string, keyof FormState> = { category: 'categorySlug', department: 'departmentSlug' }
  const result: Errors = {}
  for (const [key, message] of Object.entries(fields)) {
    const target = alias[key] ?? key
    if (target in EMPTY) result[target as keyof FormState] = message
  }
  return result
}

function focusFirstError(errors: Errors) {
  const first = Object.keys(errors).find(k => errors[k as keyof FormState])
  if (first) document.getElementById(`product-${first}`)?.focus()
}

function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2 min-h-8">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
        className="w-4 h-4 accent-leaf-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf-100"
      />
      <label htmlFor={id} className="text-sm text-ink">{label}</label>
    </div>
  )
}

function ImagePreview({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className="aspect-square rounded-xl bg-gray-50 border border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 text-xs text-gray-500 text-center p-4">
        <ImageOff className="w-6 h-6 text-gray-400" aria-hidden />
        {failed ? 'Não foi possível carregar essa imagem.' : 'A pré-visualização aparece quando o endereço for válido.'}
      </div>
    )
  }
  return (
    <div className="relative aspect-square rounded-xl bg-gray-50 overflow-hidden border border-gray-200/70">
      <Image src={src} alt="Pré-visualização da imagem do produto" fill sizes="(min-width: 1024px) 320px, 100vw" className="object-contain" onError={() => setFailed(true)} />
    </div>
  )
}
