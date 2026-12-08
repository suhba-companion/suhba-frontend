import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LanguageSwitcher } from './LanguageSwitcher'
import i18n from '../i18n'

afterEach(async () => {
  localStorage.clear()
  // Switching back re-renders any still-mounted switcher, so it belongs inside act.
  await act(async () => {
    await i18n.changeLanguage('de')
  })
})

describe('LanguageSwitcher', () => {
  it('marks the current language as pressed', () => {
    render(<LanguageSwitcher />)
    expect(screen.getByRole('button', { name: /Deutsch/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /English/ })).toHaveAttribute('aria-pressed', 'false')
  })

  it('switches the app to English on click', async () => {
    render(<LanguageSwitcher />)
    await userEvent.click(screen.getByRole('button', { name: /English/ }))
    expect(i18n.language).toBe('en')
    expect(screen.getByRole('button', { name: /English/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('remembers the choice so a reload keeps it', async () => {
    render(<LanguageSwitcher />)
    await userEvent.click(screen.getByRole('button', { name: /English/ }))
    expect(localStorage.getItem('suhba.language')).toBe('en')
  })

  it('sets the document language for screen readers', async () => {
    render(<LanguageSwitcher />)
    await userEvent.click(screen.getByRole('button', { name: /English/ }))
    expect(document.documentElement.lang).toBe('en')
  })

  it('labels both options by name, not by flag', () => {
    render(<LanguageSwitcher />)
    expect(screen.getByRole('group', { name: 'Sprache' })).toBeInTheDocument()
    expect(screen.getByText('DE')).toBeInTheDocument()
    expect(screen.getByText('EN')).toBeInTheDocument()
  })
})
