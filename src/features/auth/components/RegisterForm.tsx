import { useActionState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Button } from '@/shared/ui/Button'
import { CheckboxField } from '@/shared/ui/CheckboxField'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { GENDERS, initialAuthFormState, registerAction } from '../actions'

export function RegisterForm({ onRegistered }: { onRegistered: () => void }) {
  const { t } = useTranslation('auth')
  const [state, action, pending] = useActionState(registerAction, initialAuthFormState)

  useEffect(() => {
    if (state.ok) onRegistered()
  }, [state.ok, onRegistered])

  return (
    // React resets the form after every submit: cancelled, so an error never clears what was typed.
    <form
      action={action}
      onReset={(event) => event.preventDefault()}
      noValidate
      className="grid gap-3"
    >
      {state.formError ? (
        <p role="alert" className="border-2 border-error bg-surface p-3 font-semibold">
          {t(state.formError)}
        </p>
      ) : null}
      <TextField
        name="name"
        autoComplete="name"
        label={t('fields.name')}
        error={state.fieldErrors.name ? t(state.fieldErrors.name) : undefined}
      />
      <SelectField
        name="gender"
        label={t('fields.gender')}
        error={state.fieldErrors.gender ? t(state.fieldErrors.gender) : undefined}
      >
        <option value="">{t('fields.genderPlaceholder')}</option>
        {GENDERS.map((gender) => (
          <option key={gender} value={gender}>
            {t(`gender.${gender}`)}
          </option>
        ))}
      </SelectField>
      <TextField
        name="email"
        type="email"
        autoComplete="email"
        label={t('fields.email')}
        error={state.fieldErrors.email ? t(state.fieldErrors.email) : undefined}
      />
      <TextField
        name="confirmEmail"
        type="email"
        autoComplete="off"
        label={t('fields.confirmEmail')}
        error={state.fieldErrors.confirmEmail ? t(state.fieldErrors.confirmEmail) : undefined}
      />
      <TextField
        name="password"
        type="password"
        autoComplete="new-password"
        label={t('fields.password')}
        error={state.fieldErrors.password ? t(state.fieldErrors.password) : undefined}
      />
      <TextField
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        label={t('fields.confirmPassword')}
        error={state.fieldErrors.confirmPassword ? t(state.fieldErrors.confirmPassword) : undefined}
      />
      <CheckboxField
        name="terms"
        error={state.fieldErrors.terms ? t(state.fieldErrors.terms) : undefined}
      >
        {t('register.acceptTerms')} {/* New tab, so what was typed in the form isn't lost. */}
        <Link
          to="/terms"
          target="_blank"
          className="font-semibold text-accent underline underline-offset-4"
        >
          {t('register.terms')}
        </Link>
      </CheckboxField>
      <Button type="submit" variant="primary" loading={pending} className="mt-2">
        {t('register.submit')}
      </Button>
    </form>
  )
}
