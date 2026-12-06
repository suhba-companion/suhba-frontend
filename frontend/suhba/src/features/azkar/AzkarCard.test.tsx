import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AzkarCard } from './AzkarCard'
import type { Dhikr } from '../../types'

const MOCK_DHIKR: Dhikr = {
  id: 'dhikr-1',
  ar: 'سُبْحَانَ اللّهِ',
  latin: 'Subḥānallāh',
  de: 'Gepriesen sei Allah',
  count: '33×',
  title: 'Tasbīḥ',
  when: 'nach jedem Pflichtgebet',
  source: 'Muslim 597',
  grading: 'Sahih',
  hadith: 'Abū Huraira berichtete: Der Prophet ﷺ sagte: „Wer nach jedem Gebet …“',
}

describe('AzkarCard', () => {
  it('renders Arabic text', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('سُبْحَانَ اللّهِ')).toBeInTheDocument()
  })

  it('renders transliteration', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('Subḥānallāh')).toBeInTheDocument()
  })

  it('renders English meaning', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('Gepriesen sei Allah')).toBeInTheDocument()
  })

  it('renders count badge', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('33×')).toBeInTheDocument()
  })

  it('count badge has accessible label', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByLabelText(/33× Wiederholungen/)).toBeInTheDocument()
  })

  it('Arabic text has dir=rtl and lang=ar', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    const el = screen.getByText('سُبْحَانَ اللّهِ')
    expect(el).toHaveAttribute('dir', 'rtl')
    expect(el).toHaveAttribute('lang', 'ar')
  })

  it('renders the occasion title', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('Tasbīḥ')).toBeInTheDocument()
  })

  it('keeps source and grading off the card until asked', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.queryByText('Muslim 597')).not.toBeInTheDocument()
    expect(screen.queryByText('Sahih')).not.toBeInTheDocument()
    expect(screen.queryByText('nach jedem Pflichtgebet')).not.toBeInTheDocument()
  })

  it('shows source and grading after the info button', async () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)

    await userEvent.click(screen.getByRole('button', { name: /Quelle zu Tasbīḥ anzeigen/ }))

    expect(screen.getByText('Muslim 597')).toBeInTheDocument()
    expect(screen.getByText('Sahih')).toBeInTheDocument()
  })

  // Eine Nummer allein kann niemand nachlesen. Steht hinter der Karte ein Hadith,
  // steht er im Panel in Worten, die Fundstelle darunter.
  it('spells the hadith out above its reference', async () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)

    await userEvent.click(screen.getByRole('button', { name: /Quelle zu Tasbīḥ anzeigen/ }))

    expect(screen.getByText(/Abū Huraira berichtete/)).toBeInTheDocument()
  })

  // Jede Karte trägt den Knopf, auch die ohne Hadith: ein Knopf, der mal da ist und
  // mal nicht, ist die größere Irritation als ein kurzes Panel.
  it('carries the info button even without a hadith', async () => {
    const quran = {
      ...MOCK_DHIKR,
      hadith: undefined,
      source: "Qur'an 2:255",
      grading: "Qur'an",
      note: 'Übersetzung: Bubenheim & Elyas',
    }
    render(<ul><AzkarCard dhikr={quran} /></ul>)

    await userEvent.click(screen.getByRole('button', { name: /Quelle zu Tasbīḥ anzeigen/ }))

    expect(screen.getByText(/Qur'an 2:255/)).toBeInTheDocument()
    expect(screen.getByText(/Übersetzung: Bubenheim & Elyas/)).toBeInTheDocument()
  })

  // "Quelle: Qur'an 2:255" und darunter "Einstufung: Qur'an" sagt zweimal dasselbe.
  it('drops the grading when the source already starts with it', async () => {
    const quran = { ...MOCK_DHIKR, hadith: undefined, source: "Qur'an 2:255", grading: "Qur'an" }
    render(<ul><AzkarCard dhikr={quran} /></ul>)

    await userEvent.click(screen.getByRole('button', { name: /Quelle zu Tasbīḥ anzeigen/ }))

    expect(screen.queryByText('EINSTUFUNG')).not.toBeInTheDocument()
  })

  it('keeps a grading that says more than the source', async () => {
    const quls = {
      ...MOCK_DHIKR,
      hadith: undefined,
      source: "Qur'an 112; Tugend morgens/abends: Abū Dāwūd 5082",
      grading: "Qur'an / Tugend hasan",
    }
    render(<ul><AzkarCard dhikr={quls} /></ul>)

    await userEvent.click(screen.getByRole('button', { name: /Quelle zu Tasbīḥ anzeigen/ }))

    expect(screen.getByText("Qur'an / Tugend hasan")).toBeInTheDocument()
  })

  // Wie oft steht im Zähl-Badge, morgens oder abends sagt die Sammlung. Noch einmal
  // als Zeile im Panel wäre dieselbe Auskunft zum dritten Mal.
  it('leaves the timing out of the details', async () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)

    await userEvent.click(screen.getByRole('button', { name: /Quelle zu Tasbīḥ anzeigen/ }))

    expect(screen.queryByText('nach jedem Pflichtgebet')).not.toBeInTheDocument()
  })

  // Der Info-Knopf steht neben dem Zähl-Knopf und verhält sich wie er: eigener
  // Tooltip, der mitgeht, statt stumm dazustehen.
  it('carries a tooltip like the counter button', async () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('Quelle anzeigen')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Quelle zu Tasbīḥ anzeigen/ }))

    expect(screen.getByText('Quelle ausblenden')).toBeInTheDocument()
  })

  it('closes the details again on a second click', async () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    const open = screen.getByRole('button', { name: /Quelle zu Tasbīḥ anzeigen/ })

    await userEvent.click(open)
    await userEvent.click(screen.getByRole('button', { name: /Quelle zu Tasbīḥ ausblenden/ }))

    expect(screen.queryByText('Muslim 597')).not.toBeInTheDocument()
  })

  it('has no counter button without onSelect', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.queryByRole('button', { name: /zählen/ })).not.toBeInTheDocument()
  })

  it('opens the counter only from the counter button, not from the card', async () => {
    const onSelect = vi.fn()
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} onSelect={onSelect} /></ul>)

    await userEvent.click(screen.getByText('سُبْحَانَ اللّهِ'))
    expect(onSelect).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: /Tasbīḥ zählen/ }))
    expect(onSelect).toHaveBeenCalledWith(MOCK_DHIKR)
  })
})
