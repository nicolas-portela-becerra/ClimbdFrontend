import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useBlocker, useLocation, useNavigate } from 'react-router-dom'
import { WallHoldMapStatusEnum, type WallHoldDto, type WallHoldMap } from '@api'
import { wallHoldsApi } from '@/api/client'
import { saveWallHoldMap, useSaveWallHoldMap, useWallHoldMap } from '@/api/queries/useWallHoldMap'
import { useToast } from '@/shared/hooks/useToast'
import { apiErrorKind } from '@/shared/lib/apiError'
import { storage } from '@/shared/lib/storage'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { ErrorState } from '@/shared/ui/ErrorState'
import { ModalHeader } from '@/shared/ui/ModalPanel'
import { Spinner } from '@/shared/ui/Spinner'
import {
  holdsFromDto,
  toDto,
  useHoldMapEditor,
  MIN_POINTS,
  type MapHold,
} from '../useHoldMapEditor'
import { useHoldMapLock } from '../useHoldMapLock'
import { HoldMapCanvas } from './HoldMapCanvas'

const draftKey = (userId: number, wallId: number) => `climbd.holdmap.${userId}.${wallId}`

// Unsaved outlines stay on the phone: mobile browsers kill tabs and mapping a wall takes a while.
// `version` is the map version the draft was drawn on, to tell whether someone saved since.
type Draft = { version: string | null; holds: WallHoldDto[] }

function readDraft(key: string): Draft | null {
  try {
    const raw = storage.get(key)
    const draft = raw ? (JSON.parse(raw) as Partial<Draft>) : null
    return draft && Array.isArray(draft.holds)
      ? { version: draft.version ?? null, holds: draft.holds }
      : null
  } catch {
    return null
  }
}

const versionOf = (map: WallHoldMap) => map.version?.toISOString() ?? null

// A draft can name holds deleted on the server since (the backend rejects those ids): they come back
// as new holds.
function withLiveIds(holds: WallHoldDto[], map: WallHoldMap): WallHoldDto[] {
  const live = new Set(map.holds.map((hold) => hold.id))
  return holds.map(({ id, ...hold }) => (id !== undefined && live.has(id) ? { id, ...hold } : hold))
}

type Props = { gymId: number; wallId: number; userId: number }

// No interaction for this long pauses mapping (autosave + release), so a phone left open on the
// editor doesn't keep the wall locked.
const IDLE_MS = 10 * 60_000

// How a session ended on its own: `done` settles once the automatic save (or release) is over.
// 'kept': the save failed and the changes are only in the draft on this device.
type Pause = { reason: 'hidden' | 'idle'; done: Promise<'saved' | 'kept'> }

// Only one person maps a wall at a time. Each session takes the wall's lock and loads the map fresh;
// leaving the phone, hiding or closing the tab, or going idle ends it with an automatic save that also
// releases the lock. Coming back starts a new session.
export function HoldMapScreen({ gymId, wallId, userId }: Props) {
  const { t } = useTranslation('holdMap')
  const navigate = useNavigate()
  const [session, setSession] = useState(0)
  const [paused, setPaused] = useState<Pause | null>(null)

  const location = useLocation()
  // Pushing the wall again would leave the editor behind it, so the wall's back arrow would return here.
  // 'default' is the first entry of the session (direct link): nothing to go back to, so replace.
  const back = () => {
    if (location.key !== 'default') void navigate(-1)
    else void navigate(`/gyms/${gymId}/walls/${wallId}`, { replace: true })
  }
  const header = <ModalHeader title={t('title')} closeLabel={t('close')} onClose={back} />

  if (paused) {
    return (
      <Paused
        pause={paused}
        header={header}
        onResume={() => {
          setPaused(null)
          setSession((n) => n + 1)
        }}
      />
    )
  }
  return (
    <Session
      key={session}
      gymId={gymId}
      wallId={wallId}
      userId={userId}
      header={header}
      onBack={back}
      onPause={setPaused}
    />
  )
}

function Paused({
  pause,
  header,
  onResume,
}: {
  pause: Pause
  header: ReactNode
  onResume: () => void
}) {
  const { t } = useTranslation('holdMap')
  const [outcome, setOutcome] = useState<'saved' | 'kept' | null>(null)

  useEffect(() => {
    let active = true
    void pause.done.then((result) => {
      if (active) setOutcome(result)
    })
    return () => {
      active = false
    }
  }, [pause])

  // Back from another app or tab: carry on where they were, once the save is over.
  const resumeOnVisible = useEffectEvent(() => {
    if (document.visibilityState === 'visible') onResume()
  })
  useEffect(() => {
    if (pause.reason !== 'hidden' || outcome === null) return
    resumeOnVisible()
    document.addEventListener('visibilitychange', resumeOnVisible)
    return () => document.removeEventListener('visibilitychange', resumeOnVisible)
  }, [pause.reason, outcome])

  return (
    <>
      {header}
      <ErrorState
        title={t('paused.title')}
        message={
          outcome === null
            ? t('paused.saving')
            : outcome === 'saved'
              ? t('paused.saved')
              : t('paused.kept')
        }
      >
        <Button
          variant="primary"
          loading={outcome === null}
          onClick={onResume}
          className="mt-3 max-w-xs"
        >
          {t('paused.resume')}
        </Button>
      </ErrorState>
    </>
  )
}

function Session({
  gymId,
  wallId,
  userId,
  header,
  onBack,
  onPause,
}: Props & { header: ReactNode; onBack: () => void; onPause: (pause: Pause) => void }) {
  const { t } = useTranslation(['holdMap', 'common'])
  const key = draftKey(userId, wallId)
  const [draft] = useState(() => readDraft(key))
  // undefined: asking whether to restore the draft. The lock is taken only once the editor opens, so
  // a prompt left on screen doesn't keep the wall from others.
  const [restore, setRestore] = useState<boolean | undefined>(draft ? undefined : false)
  const asking = restore === undefined
  const latest = useWallHoldMap(wallId, asking, true)
  const { lock, retry, markReleased, markLost } = useHoldMapLock(gymId, wallId, !asking)
  const spinner = (
    <>
      {header}
      <div className="grid place-items-center py-16">
        <Spinner />
      </div>
    </>
  )

  if (asking) {
    if (latest.isError) {
      return (
        <>
          {header}
          <ErrorState
            title={t('common:error.title')}
            message={t('common:error.message')}
            action={{ label: t('common:error.retry'), onClick: () => void latest.refetch() }}
          />
        </>
      )
    }
    if (!latest.data || !latest.isFetchedAfterMount) return spinner
    // Restoring a draft over a map someone saved since replaces their outlines: say so.
    const changed = draft?.version !== versionOf(latest.data)
    return (
      <>
        {header}
        <ConfirmDialog
          open
          title={t('holdMap:draft.title')}
          message={t(changed ? 'holdMap:draft.messageChanged' : 'holdMap:draft.message')}
          cancelLabel={t('holdMap:draft.discard')}
          confirmLabel={t('holdMap:draft.restore')}
          destructive={false}
          onCancel={() => {
            storage.remove(key)
            setRestore(false)
          }}
          onConfirm={() => setRestore(true)}
        />
      </>
    )
  }

  if (lock.status === 'error') {
    return (
      <>
        {header}
        <ErrorState
          title={t('common:error.title')}
          message={t('common:error.message')}
          action={{ label: t('common:error.retry'), onClick: retry }}
        />
      </>
    )
  }
  if (lock.status === 'taken') {
    return (
      <>
        {header}
        <ErrorState
          title={t('holdMap:taken.title')}
          message={
            lock.name
              ? t('holdMap:taken.message', { name: lock.name })
              : t('holdMap:taken.messageUnknown')
          }
          action={{ label: t('holdMap:taken.retry'), onClick: retry }}
        />
      </>
    )
  }
  if (lock.status === 'pending') return spinner
  const { map } = lock

  return (
    <Editor
      gymId={gymId}
      wallId={wallId}
      map={map}
      lost={lock.lost}
      draftKey={key}
      initial={holdsFromDto(restore && draft ? withLiveIds(draft.holds, map) : map.holds)}
      restored={Boolean(restore && draft)}
      onBack={onBack}
      onReleased={markReleased}
      onLost={markLost}
      onPause={onPause}
    />
  )
}

function Editor({
  gymId,
  wallId,
  map,
  lost,
  draftKey: key,
  initial,
  restored,
  onBack,
  onReleased,
  onLost,
  onPause,
}: {
  gymId: number
  wallId: number
  map: WallHoldMap
  // Someone else holds the lock now: nothing can be saved, the draft keeps the work.
  lost: boolean
  draftKey: string
  initial: MapHold[]
  restored: boolean
  onBack: () => void
  // A save released the lock, so the session must not release it again.
  onReleased: () => void
  onLost: () => void
  onPause: (pause: Pause) => void
}) {
  const { t } = useTranslation('holdMap')
  const { showError, showSuccess } = useToast()
  const queryClient = useQueryClient()
  const save = useSaveWallHoldMap(gymId, wallId)
  const editor = useHoldMapEditor(initial, restored)
  const [saving, setSaving] = useState(false)
  const pausing = useRef(false)
  const { holds, drawing, dirty } = editor

  useEffect(() => {
    if (saving) return
    // Back to the saved map (e.g. everything undone): no draft to offer next time.
    if (!dirty) storage.remove(key)
    else storage.set(key, JSON.stringify({ version: versionOf(map), holds: holds.map(toDto) }))
  }, [dirty, saving, holds, key, map])

  const blocker = useBlocker(dirty && !saving)

  // Ends the session on its own: saves what changed and releases the lock in the same request, which
  // goes out with keepalive so it also completes when the tab is closing. An outline being drawn is
  // not saved. If the save fails, the draft on this device keeps the work.
  const pause = useEffectEvent((reason: Pause['reason']) => {
    if (pausing.current || saving) return
    pausing.current = true
    let done: Pause['done'] = Promise.resolve(dirty ? 'kept' : 'saved')
    if (dirty && !lost) {
      onReleased()
      done = saveWallHoldMap(
        queryClient,
        gymId,
        wallId,
        { holds: holds.map(toDto), release: true },
        true,
      ).then(
        () => {
          storage.remove(key)
          return 'saved' as const
        },
        () => {
          void wallHoldsApi
            .unlockWallHoldMap({ wallImageId: wallId, gymId }, { keepalive: true })
            .catch(() => undefined)
          return 'kept' as const
        },
      )
    }
    onPause({ reason, done })
  })

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') pause('hidden')
    }
    const onPageHide = () => pause('hidden')
    let idle = setTimeout(() => pause('idle'), IDLE_MS)
    const onActivity = () => {
      clearTimeout(idle)
      idle = setTimeout(() => pause('idle'), IDLE_MS)
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    // Capture: the canvas handles its own pointer events.
    for (const type of ['pointerdown', 'keydown', 'wheel'] as const) {
      document.addEventListener(type, onActivity, { capture: true, passive: true })
    }
    return () => {
      clearTimeout(idle)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      for (const type of ['pointerdown', 'keydown', 'wheel'] as const) {
        document.removeEventListener(type, onActivity, { capture: true })
      }
    }
  }, [])

  const submit = () => {
    setSaving(true)
    save.mutate(
      { holds: holds.map(toDto), release: true },
      {
        onSuccess: () => {
          onReleased()
          storage.remove(key)
          showSuccess(t('saved'))
          onBack()
        },
        onError: (error) => {
          setSaving(false)
          const kind = apiErrorKind(error)
          if (kind === 'conflict') onLost()
          showError(
            kind === 'conflict'
              ? t('errors.conflict')
              : kind === 'forbidden'
                ? t('errors.forbidden')
                : kind === 'invalid'
                  ? t('errors.invalid')
                  : kind === 'network'
                    ? t('errors.network')
                    : t('errors.unknown'),
          )
        },
      },
    )
  }

  const stale = map.status === WallHoldMapStatusEnum.Stale

  // z-20: below Overlay (z-30), so the leave dialog shows; above the tab bar (z-10).
  return (
    <div className="fixed inset-0 z-20 mx-auto flex max-w-xl flex-col bg-ground">
      <ModalHeader title={t('title')} closeLabel={t('close')} onClose={onBack} />
      {lost ? (
        <p role="alert" className="shrink-0 border-y-2 border-error bg-surface px-5 py-2 text-sm">
          {t('lost')}
        </p>
      ) : stale ? (
        <p role="status" className="shrink-0 border-y-2 border-ink bg-surface px-5 py-2 text-sm">
          {t('stale')}
        </p>
      ) : (
        <p className="shrink-0 px-5 pb-3 text-sm text-muted">
          {drawing ? t('hint.drawing') : t('hint.idle')}
        </p>
      )}
      <div className="min-h-0 flex-1 bg-neutral-900">
        <HoldMapCanvas wallImageId={wallId} label={t('photoLabel')} editor={editor} />
      </div>
      <div className="shrink-0 border-t-2 border-ink bg-ground px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mb-2.5 flex items-center justify-between gap-3 font-cond text-sm font-semibold tracking-wide text-muted uppercase">
          <span>{t('count', { count: holds.length })}</span>
          <span className="flex gap-2">
            {drawing ? (
              <>
                <ToolButton onClick={editor.undoPoint} disabled={drawing.length === 0}>
                  {t('actions.undoPoint')}
                </ToolButton>
                <ToolButton onClick={editor.cancelDrawing}>{t('actions.cancel')}</ToolButton>
              </>
            ) : (
              <ToolButton onClick={editor.undo} disabled={!editor.canUndo}>
                {t('actions.undo')}
              </ToolButton>
            )}
          </span>
        </div>
        {drawing ? (
          <Button
            variant="primary"
            disabled={drawing.length < MIN_POINTS}
            onClick={() => editor.finishDrawing()}
          >
            {t('actions.done')}
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={editor.startDrawing}>{t('actions.newHold')}</Button>
            {/* Also without changes: saving confirms the outlines (e.g. a stale map that still fits the
                new photo) and hands the wall back. */}
            <Button variant="primary" loading={saving} disabled={lost} onClick={submit}>
              {t('actions.save')}
            </Button>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title={t('leave.title')}
        message={t('leave.message')}
        cancelLabel={t('leave.stay')}
        confirmLabel={t('leave.leave')}
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      />
    </div>
  )
}

function ToolButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="min-h-11 border-2 border-line px-2.5 font-bold text-ink uppercase disabled:opacity-50"
    >
      {children}
    </button>
  )
}
