import { fireEvent, render, screen } from '@testing-library/react'
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { ZoomPan } from './ZoomPan'

describe('ZoomPan', () => {
  it('shows the zoom level on the reset button, in the language of the user', async () => {
    await act(() => i18n.changeLanguage('en'))
    render(<ZoomPan>photo</ZoomPan>)
    expect(screen.queryByRole('button', { name: /reset zoom/i })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByRole('button', { name: 'Reset zoom (1.6×)' })).toHaveTextContent('1.6×')
    await act(() => i18n.changeLanguage('es'))
    expect(screen.getByRole('button', { name: 'Restablecer zoom (1,6×)' })).toHaveTextContent(
      '1,6×',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer zoom (1,6×)' }))
    expect(screen.queryByRole('button', { name: /restablecer zoom/i })).toBeNull()
  })
})
