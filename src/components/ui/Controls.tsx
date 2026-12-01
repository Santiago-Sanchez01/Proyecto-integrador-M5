import { useId, useState } from 'react'
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link } from 'react-router-dom'

const variants = {
  primary: 'border-transparent bg-vault-gold text-vault-background hover:bg-vault-gold-hover',
  secondary: 'border-vault-border bg-vault-surface text-vault-text hover:border-vault-gold',
  ghost: 'border-transparent text-vault-text hover:text-vault-gold',
}
type Variant = keyof typeof variants
type Size = 'normal' | 'large'

function buttonClass(variant: Variant, size: Size) {
  return `inline-flex items-center justify-center gap-2 rounded-md border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${size === 'large' ? 'min-h-12 px-6' : 'min-h-11 px-4 text-sm'}`
}

export function Button({
  variant = 'primary',
  size = 'normal',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...props} />
}

export function ButtonLink({
  to,
  children,
  variant = 'primary',
  size = 'normal',
}: {
  to: string
  children: ReactNode
  variant?: Variant
  size?: Size
}) {
  return (
    <Link to={to} className={buttonClass(variant, size)}>
      {children}
    </Link>
  )
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }
const fieldClass =
  'min-h-11 w-full rounded-md border border-vault-border bg-vault-background px-3 text-vault-text placeholder:text-vault-muted'

export function Input({ label, hint, id, ...props }: FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        {...props}
        id={fieldId}
        aria-describedby={hint ? `${fieldId}-hint` : props['aria-describedby']}
        className={`${fieldClass} ${props.className ?? ''}`}
      />
      {hint && (
        <p id={`${fieldId}-hint`} className="text-sm text-vault-secondary">
          {hint}
        </p>
      )}
    </div>
  )
}

export function PasswordInput(props: FieldProps) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className="pr-12" />
      <button
        type="button"
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
        className="absolute right-0 top-6 grid min-h-11 w-11 place-items-center text-vault-secondary hover:text-vault-gold"
      >
        <Icon size={19} aria-hidden />
      </button>
    </div>
  )
}

export function Select({
  label,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold" htmlFor={id}>
        {label}
      </label>
      <select {...props} id={id} className={fieldClass} />
    </div>
  )
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'gold'
}) {
  return (
    <span
      className={`inline-flex rounded border px-2 py-1 text-xs font-semibold ${tone === 'gold' ? 'border-vault-gold/40 bg-vault-background text-vault-gold' : 'border-vault-border bg-vault-background text-vault-secondary'}`}
    >
      {children}
    </span>
  )
}
