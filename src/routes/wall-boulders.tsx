import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { BoulderResponseDto } from '@api'
import { canSet } from '@/features/auth/gymRoles'
import { useAuth } from '@/features/auth/useAuth'
import { BoulderList } from '@/features/boulders/components/BoulderList'
import { BoulderMenu } from '@/features/boulder-editor/components/BoulderMenu'
import { CreateBoulderModal } from '@/features/boulder-editor/components/CreateBoulderModal'
import { BoulderViewer } from '@/features/boulders/components/BoulderViewer'
import { AscentControls } from '@/features/logbook/components/AscentControls'
import { WallHeader } from '@/features/walls/components/WallHeader'
import { PlusIcon } from '@/shared/icons'
import { DropdownMenu, type MenuItem } from '@/shared/ui/DropdownMenu'
import { IconButton } from '@/shared/ui/IconButton'

// The selected boulder lives in the URL (?boulder=ID) so back, refresh and shared links work.
const getHref = (boulder: BoulderResponseDto) => `?boulder=${boulder.id}`

export default function WallBoulders() {
  const { gymId, wallId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { user, gymRoles } = useAuth()
  const { t } = useTranslation(['walls', 'editor'])
  const [creating, setCreating] = useState(false)
  const name = (location.state as { wallName?: string } | null)?.wallName

  const requested = Number(params.get('boulder'))
  const boulderId = Number.isInteger(requested) && requested > 0 ? requested : undefined

  // Opening a boulder pushed a history entry: go back to it. A direct link has none: replace the URL.
  const closeBoulder = () => {
    if (location.key !== 'default') void navigate(-1)
    else void navigate(`/gyms/${gymId}/walls/${wallId}`, { replace: true })
  }

  const items: MenuItem[] = []
  if (canSet(user, gymRoles, Number(gymId))) {
    items.push({
      label: t('walls:menu.mapHolds'),
      onSelect: () => void navigate(`/gyms/${gymId}/walls/${wallId}/holds`),
    })
  }
  items.push({ label: t('editor:title'), onSelect: () => setCreating(true) })

  return (
    // Exactly the space above the tab bar: the photo stays put and only the list scrolls.
    <div className="absolute inset-0 flex flex-col">
      <WallHeader
        gymId={Number(gymId)}
        wallId={Number(wallId)}
        name={name}
        action={
          user?.id !== undefined ? (
            <div className="flex items-center gap-1">
              <IconButton
                label={t('editor:open')}
                onClick={() => setCreating(true)}
                className="border-2 border-accent bg-accent text-on-accent"
              >
                <PlusIcon className="size-6" />
              </IconButton>
              <DropdownMenu
                label={t('walls:menu.label')}
                items={items}
                buttonClassName="bg-ground"
              />
            </div>
          ) : null
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t-2 border-ink">
          <BoulderList
            wallImageId={Number(wallId)}
            getHref={getHref}
            linkState={location.state}
            // Every user can create boulders; the ⋮ menu stays visible to all and the backend decides who
            // may edit or delete (staff of the gym, or the boulder's own creator).
            renderActions={(boulder) =>
              user?.id !== undefined ? (
                <BoulderMenu boulder={boulder} wallImageId={Number(wallId)} />
              ) : null
            }
          />
        </div>
        <BoulderViewer
          wallImageId={Number(wallId)}
          boulderId={boulderId}
          onClose={closeBoulder}
          getHref={getHref}
          linkState={location.state}
          controls={
            user?.id !== undefined && boulderId !== undefined ? (
              // A new key per boulder: the counter starts from that boulder's saved attempts.
              <AscentControls key={boulderId} userId={user.id} boulderId={boulderId} />
            ) : null
          }
        />
        {user?.id !== undefined ? (
          <CreateBoulderModal
            open={creating}
            onClose={() => setCreating(false)}
            gymId={Number(gymId)}
            wallImageId={Number(wallId)}
          />
        ) : null}
      </WallHeader>
    </div>
  )
}
