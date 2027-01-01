import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Overlay } from './Overlay'

// jsdom has no matchMedia.
vi.mock('@/shared/hooks/usePrefersReducedMotion', () => ({ usePrefersReducedMotion: () => true }))

const pageOverflow = () => document.documentElement.style.overflow

describe('Overlay', () => {
  afterEach(cleanup)

  it('locks the page scroll until the last nested overlay closes', () => {
    const outer = render(<Overlay open label="outer" children={null} />)
    const inner = render(<Overlay open label="inner" children={null} />)
    expect(pageOverflow()).toBe('hidden')

    inner.unmount()
    expect(pageOverflow()).toBe('hidden')

    outer.unmount()
    expect(pageOverflow()).toBe('')
  })
})
