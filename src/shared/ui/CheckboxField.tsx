import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { useFieldError } from '@/shared/hooks/useFieldError'

type CheckboxFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  name: string
  error?: string | undefined
  // The label, which can contain links.
  children: ReactNode
}

export function CheckboxField({ error: errorProp, children, ...props }: CheckboxFieldProps) {
  const { error, dismiss } = useFieldError(errorProp)
  const errorId = useId()

  return (
    <div className="grid gap-1">
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          onInput={dismiss}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="size-6 shrink-0 accent-accent"
          {...props}
        />
        <span>{children}</span>
      </label>
      {error ? (
        <p id={errorId} className="text-sm font-semibold text-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}
