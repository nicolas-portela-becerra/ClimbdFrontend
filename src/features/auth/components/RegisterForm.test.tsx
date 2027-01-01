import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { register } from '../session'
import { RegisterForm } from './RegisterForm'

vi.mock('../session', () => ({ login: vi.fn(), register: vi.fn() }))

describe('RegisterForm', () => {
  const onRegistered = vi.fn()

  beforeEach(async () => {
    await i18n.changeLanguage('en')
    render(<RegisterForm onRegistered={onRegistered} />, { wrapper: MemoryRouter })
    await userEvent.type(screen.getByLabelText('Name'), 'Marta')
    await userEvent.selectOptions(screen.getByLabelText('Gender'), 'WOMAN')
    await userEvent.type(screen.getByLabelText('Email'), 'marta@x.com')
    await userEvent.type(screen.getByLabelText('Repeat email'), 'marta@x.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    await userEvent.type(screen.getByLabelText('Repeat password'), 'secret123')
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create account' }))

  it('does not create the account until the terms are accepted', async () => {
    await submit()
    expect(
      await screen.findByText('Accept the terms of service to create an account'),
    ).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })

  it('creates the account once accepted', async () => {
    await userEvent.click(screen.getByRole('checkbox'))
    await submit()
    await vi.waitFor(() => expect(onRegistered).toHaveBeenCalled())
    expect(register).toHaveBeenCalledWith('Marta', 'marta@x.com', 'secret123', 'WOMAN')
  })

  it('keeps everything typed when there is an error', async () => {
    vi.mocked(register).mockRejectedValueOnce(new Error('boom'))
    await userEvent.click(screen.getByRole('checkbox'))
    await submit()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Marta')
    expect(screen.getByLabelText('Gender')).toHaveValue('WOMAN')
    expect(screen.getByLabelText('Repeat email')).toHaveValue('marta@x.com')
    expect(screen.getByLabelText('Password')).toHaveValue('secret123')
    expect(screen.getByLabelText('Repeat password')).toHaveValue('secret123')
    expect(screen.getByRole('checkbox')).toBeChecked()
  })
})
