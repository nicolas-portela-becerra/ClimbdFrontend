import { useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useFieldError } from '@/shared/hooks/useFieldError'
import { cn } from '@/shared/lib/cn'
import { validatePhoto, WALL_PHOTO_TYPES } from '../photo'

type PhotoPickerProps = {
  // Called with the file to upload (or null when there is none) and whether to store it at full
  // resolution.
  onChange: (photo: File | null, fullResolution: boolean) => void
  error: string | undefined
  // The photo the wall has now (when editing): shown until another one is chosen.
  current?: Blob | undefined
}

// File picker with a preview. The full-resolution choice only applies to a new photo, so it shows once
// one is picked.
export function PhotoPicker({ onChange, error: errorProp, current }: PhotoPickerProps) {
  const { t } = useTranslation('walls')
  const { error: fieldError, dismiss } = useFieldError(errorProp)
  const [shown, setShown] = useState<File | null>(null)
  const [fullResolution, setFullResolution] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)
  const error = pickError ?? fieldError
  const preview = shown ?? current

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    dismiss()
    const invalid = validatePhoto(file)
    if (invalid) {
      setPickError(t(invalid))
      return
    }
    setPickError(null)
    setShown(file)
    onChange(file, fullResolution)
  }

  return (
    <div className="grid gap-2">
      <span className="font-cond text-sm font-semibold tracking-wide uppercase">
        {t('upload.photo')}
      </span>
      <p className="text-sm text-muted">{t('upload.hint')}</p>
      <div className="grid min-h-56 place-items-center bg-neutral-800">
        {preview ? (
          <img
            alt={t('upload.previewLabel')}
            className="max-h-72 w-full object-contain"
            // The ref owns the object URL: created when the element shows this file, revoked after.
            ref={(img) => {
              if (!img) return
              const url = URL.createObjectURL(preview)
              img.src = url
              return () => URL.revokeObjectURL(url)
            }}
          />
        ) : null}
      </div>
      <label
        className={cn(
          'flex min-h-12 cursor-pointer items-center justify-center border-2 border-ink bg-surface px-4 font-cond text-lg font-bold tracking-wide uppercase',
          'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink',
        )}
      >
        {/* With accept limited to JPEG/PNG, iOS converts HEIC photos to JPEG when picking. */}
        <input
          type="file"
          accept={WALL_PHOTO_TYPES.join(',')}
          onChange={pick}
          className="sr-only"
        />
        {preview ? t('upload.change') : t('upload.choose')}
      </label>
      {shown ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input
            type="checkbox"
            checked={fullResolution}
            onChange={(event) => {
              setFullResolution(event.target.checked)
              onChange(shown, event.target.checked)
            }}
            className="size-5 accent-accent"
          />
          {t('upload.fullResolution')}
        </label>
      ) : null}
      {error ? <p className="text-sm font-semibold text-error">{error}</p> : null}
    </div>
  )
}
