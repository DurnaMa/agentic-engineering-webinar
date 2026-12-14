import { useId, type InputHTMLAttributes } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
}

export function FormField({ label, hint, ...inputProps }: FormFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  return (
    <div className="form-field">
      <label className="form-field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="form-field__input"
        aria-describedby={hint ? hintId : undefined}
        {...inputProps}
      />
      {hint && (
        <span id={hintId} className="form-field__hint">
          {hint}
        </span>
      )}
    </div>
  )
}

export function FormError({ message }: { message: string | null }) {
  return message ? (
    <p className="form-error" role="alert">
      {message}
    </p>
  ) : null
}
