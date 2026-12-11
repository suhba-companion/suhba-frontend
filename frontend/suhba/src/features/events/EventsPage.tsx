import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useVirtualizer } from '@tanstack/react-virtual'
import { CalendarPlus } from '@phosphor-icons/react'
import { Modal, LoadingState, LocationNotice } from '@components'
import { AddEventModal } from '@features/submit'
import { useEvents } from './useEvents'
import { EventCard } from './EventCard'
import { EventDetailModal } from './EventDetailModal'
import { EventsFilter } from './EventsFilter'
import type { Event } from '../../types'

export function EventsPage(): JSX.Element {
  const { t } = useTranslation()
  const {
    filteredEvents, activeFilter, setFilter, audienceFilter, setAudienceFilter,
    languageFilter, setLanguageFilter,
    query, setQuery, loading,
  } = useEvents()
  const activeFilterCount =
    (activeFilter === 'Alle' ? 0 : 1) +
    (audienceFilter === null ? 0 : 1) +
    (languageFilter === null ? 0 : 1)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const parentRef = useRef<HTMLDivElement>(null)

  const virtualizer = useVirtualizer({
    count: filteredEvents.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 170,
    overscan: 5,
  })

  function handleSelect(id: string): void {
    const event = filteredEvents.find((e) => e.id === id) ?? null
    setSelectedEvent(event)
  }

  return (
    <>
      <div className="flex flex-col h-full">
        <LocationNotice />
        {/* Fixed header: search + filter toggle + count */}
        <div className="p-4 space-y-3 shrink-0">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('events.searchPlaceholder')}
            aria-label={t('events.searchLabel')}
            className="w-full bg-cream-card border border-divider rounded-card px-4 py-2.5 text-sm text-text-dark placeholder:text-text-muted outline-none focus:border-sage-light"
          />
          <div className="space-y-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setIsFilterOpen((v) => !v)}
                aria-expanded={isFilterOpen}
                className="shrink-0 flex items-center gap-1.5 bg-moss text-cream-card rounded-full px-3 py-1.5 text-xs font-medium hover:opacity-90 active:opacity-90 transition-colors"
              >
                {t('events.filter')}
                {activeFilterCount > 0 && (
                  <span className="bg-white/30 text-cream-card rounded-full w-4 h-4 text-[10px] flex items-center justify-center leading-none">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-text-muted">
                {loading ? '…' : t('events.count', { count: filteredEvents.length })}
              </span>

              <button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-primary bg-cream-card px-3 py-1.5 text-xs font-medium text-primary hover:border-moss hover:text-moss active:border-moss active:text-moss transition-colors"
              >
                <CalendarPlus size={14} weight="bold" aria-hidden="true" />
                {t('events.addEvent')}
              </button>
            </div>
          </div>

          {isFilterOpen && (
            <EventsFilter
              activeFilter={activeFilter}
              onSetFilter={setFilter}
              activeAudience={audienceFilter}
              onSetAudience={setAudienceFilter}
              activeLanguage={languageFilter}
              onSetLanguage={setLanguageFilter}
              onReset={() => {
                setFilter('Alle')
                setAudienceFilter(null)
                setLanguageFilter(null)
                setIsFilterOpen(false)
              }}
              onApply={() => setIsFilterOpen(false)}
            />
          )}
        </div>

        {/* Scrollable virtualized list. overscroll-contain am Scroller: sonst reicht
            der Flick am Listenende an <main> weiter, die Kopfzeile mit Suche und
            "Event vorschlagen" rutscht weg und der Footer schiebt sich über der
            Navigation ins Bild. */}
        {loading ? (
          <LoadingState className="py-8" />
        ) : filteredEvents.length === 0 ? (
          <div className="flex-1 flex items-center justify-center px-8 text-center text-text-muted text-sm">
            {t('events.empty')}
          </div>
        ) : (
          <div ref={parentRef} className="flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
            <ul
              style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}
              className="list-none m-0 p-0 pt-4"
            >
              {virtualizer.getVirtualItems().map((virtualItem) => (
                <li
                  key={virtualItem.key}
                  data-index={virtualItem.index}
                  ref={virtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualItem.start}px)`,
                    paddingBottom: '16px',
                  }}
                >
                  <EventCard
                    event={filteredEvents[virtualItem.index]}
                    onSelect={handleSelect}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {selectedEvent !== null && (
        <Modal title={selectedEvent.title} onClose={() => setSelectedEvent(null)}>
          <EventDetailModal event={selectedEvent} />
        </Modal>
      )}

      {isAddOpen && <AddEventModal onClose={() => setIsAddOpen(false)} />}
    </>
  )
}
