import { useId } from 'react'
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { cn } from '../../lib/cn'

type FieldShellProps = {
  label: string
  hint?: string
  error?: string
  htmlFor: string
  children: ReactNode
  className?: string
}

function FieldShell({ label, hint, error, htmlFor, children, className }: FieldShellProps) {
  return (
    <div className={cn('field', className)}>
      <label className="field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <span className="field__error" role="alert">
          [!] {error}
        </span>
      ) : (
        hint && <span className="field__hint">{hint}</span>
      )}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
}

export function Input({ label, hint, error, id, className, ...rest }: InputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={inputId}>
      <input id={inputId} className={cn('input', className)} {...rest} />
    </FieldShell>
  )
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

export function Select({ label, hint, error, id, className, children, ...rest }: SelectProps) {
  const autoId = useId()
  const selectId = id ?? autoId
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={selectId}>
      <select id={selectId} className={cn('select', className)} {...rest}>
        {children}
      </select>
    </FieldShell>
  )
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  hint?: string
  error?: string
}

export function Textarea({ label, hint, error, id, className, ...rest }: TextareaProps) {
  const autoId = useId()
  const textareaId = id ?? autoId
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={textareaId}>
      <textarea id={textareaId} className={cn('textarea', className)} {...rest} />
    </FieldShell>
  )
}
