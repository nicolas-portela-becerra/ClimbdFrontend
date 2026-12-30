import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { TabBar } from './TabBar'

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <TabBar
        label="nav"
        items={[
          { label: 'Walls', icon: null, to: '/gyms/3', section: '/gyms' },
          { label: 'Me', icon: null, to: '/me' },
        ]}
      />
    </MemoryRouter>,
  )
  return (name: string) => screen.getByRole('link', { name }).getAttribute('aria-current')
}

describe('TabBar', () => {
  afterEach(cleanup)

  it.each(['/gyms', '/gyms/3', '/gyms/7/walls/1'])(
    'marks the whole section active at %s',
    (path) => {
      const current = renderAt(path)
      expect(current('Walls')).toBe('page')
      expect(current('Me')).toBeNull()
    },
  )

  it('does not match a path that only starts with the same letters', () => {
    expect(renderAt('/menu')('Me')).toBeNull()
  })
})
