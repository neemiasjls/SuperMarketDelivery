'use client'
import { useId } from 'react'
import { cn } from '@/lib/utils'
import { fieldErrorCls, inputCls, labelCls } from '@/lib/checkout-forms'

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>

interface FieldProps extends InputProps {
  label: string
  value: string
  onValueChange: (value: string) => void
  error?: string
  hint?: string
}

// Input com label associado, mensagem de erro ligada por aria-describedby.
export function Field({
  label, value, onValueChange, error, hint, className, id, 'aria-describedby': extraDescribedBy, ...rest
}: FieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const errorId = `${inputId}-erro`
  const hintId = `${inputId}-dica`
  const describedBy =
    [error ? errorId : null, hint && !error ? hintId : null, extraDescribedBy].filter(Boolean).join(' ') || undefined
  return (
    <div className={className}>
      <label htmlFor={inputId} className={labelCls}>{label}</label>
      <input
        id={inputId}
        value={value}
        onChange={e => onValueChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={inputCls}
        {...rest}
      />
      {hint && !error && <p id={hintId} className="mt-1.5 text-xs text-gray-500">{hint}</p>}
      {error && <p id={errorId} className={fieldErrorCls}>{error}</p>}
    </div>
  )
}

interface SelectFieldProps {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  error?: string
  className?: string
  autoComplete?: string
}

export function SelectField({ label, value, onValueChange, options, placeholder, error, className, autoComplete }: SelectFieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={e => onValueChange(e.target.value)}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-erro` : undefined}
        className={cn(inputCls, 'pr-8')}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <p id={`${id}-erro`} className={fieldErrorCls}>{error}</p>}
    </div>
  )
}
