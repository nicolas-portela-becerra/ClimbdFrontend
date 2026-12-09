import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MoreIcon } from '@/shared/icons'
import { cn } from '@/shared/lib/cn'
import { IconButton } from './IconButton'

export type MenuItem = { label: string; onSelect: () => void; destructive?: boolean }

type DropdownMenuProps = {
  // Accessible name of the three-dots button.
  label: string
  items: MenuItem[]
  className?: string
  // Extra classes for the three-dots button (e.g. a background when it sits over a photo).
  buttonClassName?: string
  // Icon of the button (three dots by default).
  icon?: ReactNode
}

// Three-dots button that opens a small list of actions. Closes on a click outside, on Escape, or after
// choosing an item.
export function DropdownMenu({
  label,
  items,
  className,
  buttonClassName,
  icon,
}: DropdownMenuProps) {
  // Where the open list sits on screen; undefined while closed.
  const [position, setPosition] = useState<CSSProperties>()
  const open = position !== undefined
  const close = () => setPosition(undefined)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // The list floats over the page (fixed, in a portal) so scrolling boxes neither clip it nor grow
  // with it. It hangs from the button's right edge, opening upwards in the lower half of the screen.
  const toggle = () => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (open || !rect) return close()
    const right = document.documentElement.clientWidth - rect.right
    setPosition(
      rect.bottom > window.innerHeight / 2
        ? { right, bottom: window.innerHeight - rect.top }
        : { right, top: rect.bottom },
    )
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) close()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    // A fixed list would drift away from its button: any scroll closes it.
    const onScroll = () => close()
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [open])

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <IconButton
        label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className={buttonClassName}
        onClick={toggle}
      >
        {icon ?? <MoreIcon className="size-6" />}
      </IconButton>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              style={position}
              className="fixed z-40 w-max min-w-40 animate-stage-in border-2 border-ink bg-ground motion-reduce:animate-none"
            >
              {items.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  autoFocus={index === 0}
                  onClick={() => {
                    close()
                    item.onSelect()
                  }}
                  className={cn(
                    'flex min-h-11 w-full items-center px-4 text-left font-cond text-lg font-bold tracking-wide whitespace-nowrap uppercase active:bg-surface',
                    index > 0 && 'border-t border-line',
                    item.destructive && 'text-error',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
