import { useTranslation } from 'react-i18next'
import { dateLocale } from '../../utils/dateLocale'
import {
  HandsPraying, Microphone, BookOpen, Users, Person, SoccerBall,
  HandHeart, Question, MapPin, Clock, Phone, ArrowSquareOut, NotePencil,
  UserPlus, Repeat, PencilRuler,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import type { Event, EventCategory } from '../../types'
import { buildDirectionsUrl } from '@utils/maps'
import { formatEventTime } from '@utils/eventTime'
import { formatEventPrice } from '@utils/eventPrice'
import { AUDIENCE_LABEL_KEYS } from './audience'
import { LANGUAGE_LABEL_KEYS } from './language'
import { formatRecurrence, formatRecurrenceEnd } from './recurrence'
import { RegistrationLink } from './RegistrationLink'

const CATEGORY_ICONS: Record<EventCategory, Icon> = {
  Gebet: HandsPraying,
  Vortrag: Microphone,
  Kurs: BookOpen,
  Workshop: PencilRuler,
  Community: Users,
  Jugend: Person,
  Sport: SoccerBall,
  Spende: HandHeart,
  'Neue Muslime': UserPlus,
  Sonstige: Question,
}

const CATEGORY_COLORS: Record<EventCategory, string> = {
  Gebet: 'bg-emerald-100 text-emerald-800',
  Vortrag: 'bg-blue-100 text-blue-800',
  Kurs: 'bg-purple-100 text-purple-800',
  Workshop: 'bg-indigo-100 text-indigo-800',
  Community: 'bg-orange-100 text-orange-800',
  Jugend: 'bg-yellow-100 text-yellow-800',
  Sport: 'bg-red-100 text-red-800',
  Spende: 'bg-pink-100 text-pink-800',
  'Neue Muslime': 'bg-teal-100 text-teal-800',
  Sonstige: 'bg-gray-100 text-gray-800',
}

function formatDate(isoStr: string): string {
  return new Date(isoStr).toLocaleDateString(dateLocale(), {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Vienna',
  })
}

interface EventDetailModalProps {
  event: Event
}

export function EventDetailModal({ event }: EventDetailModalProps): JSX.Element {
  const { t } = useTranslation()
  const repeat = formatRecurrence(event, t)
  const repeatEnd = formatRecurrenceEnd(event, t)
  const price = formatEventPrice(event, t)
  function handleRoute(): void {
    window.open(buildDirectionsUrl(event), '_blank', 'noopener,noreferrer')
  }

  return (
    <div>
      <div className="bg-cream-card px-5 pt-5 pb-4 border-b border-divider">
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          {event.categories.map((category) => {
            const CategoryIcon = CATEGORY_ICONS[category]
            return (
              <span
                key={category}
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-pill ${CATEGORY_COLORS[category]}`}
              >
                <CategoryIcon size={11} weight="bold" aria-hidden="true" />
                {category}
              </span>
            )
          })}
          {event.isFree && (
            <span className="text-xs font-medium text-primary bg-sage-tint px-2.5 py-1 rounded-pill">
              {t('events.free')}
            </span>
          )}
          {price !== undefined && (
            <span className="text-xs font-medium text-primary bg-sage-tint px-2.5 py-1 rounded-pill">
              {price}
            </span>
          )}
          {event.requiresRegistration && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-moss bg-cream-card border border-sage-light px-2.5 py-1 rounded-pill">
              <NotePencil size={11} weight="bold" aria-hidden="true" />
              {t('events.registrationRequired')}
            </span>
          )}
          {event.languages.map((language) => (
            <span
              key={language}
              className="text-xs font-medium text-moss bg-cream-card border border-sage-light px-2.5 py-1 rounded-pill"
            >
              {t(LANGUAGE_LABEL_KEYS[language])}
            </span>
          ))}
          {event.audience !== undefined && (
            <span className="text-xs font-medium text-moss bg-cream-card border border-sage-light px-2.5 py-1 rounded-pill">
              {t(AUDIENCE_LABEL_KEYS[event.audience])}
            </span>
          )}
        </div>
        <h3 className="text-xl font-semibold text-text-dark leading-snug">{event.title}</h3>
      </div>

      <div className="p-5 space-y-4">
        <div className="flex items-start gap-3 bg-cream-card border border-divider rounded-card p-4">
          <Clock size={18} className="text-primary mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-text-dark">{formatDate(event.startTime)}</p>
            <p className="text-sm text-text-muted">{formatEventTime(event, t)}</p>
            {repeat !== undefined && (
              <p className="text-sm text-moss font-medium mt-1 inline-flex items-center gap-1.5">
                <Repeat size={13} weight="bold" aria-hidden="true" />
                {repeatEnd !== undefined ? `${repeat} · ${repeatEnd}` : repeat}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3">
          <MapPin size={18} className="text-primary mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm text-text-dark">{event.address}</p>
            <p className="text-xs text-text-muted">{event.district}</p>
          </div>
        </div>

        {event.organizer !== undefined && (
          <div className="flex items-start gap-3">
            <Users size={18} className="text-text-muted mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-sm text-text-dark">{event.organizer}</p>
          </div>
        )}

        {event.contactInfo !== undefined && (
          <div className="flex items-start gap-3">
            <Phone size={18} className="text-text-muted mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-sm text-text-dark">{event.contactInfo}</p>
          </div>
        )}

        {event.description !== undefined && (
          <p className="text-sm text-text-muted leading-relaxed">{event.description}</p>
        )}

        {event.registrationUrl !== undefined && (
          <RegistrationLink url={event.registrationUrl} />
        )}

        <button
          type="button"
          onClick={handleRoute}
          className="w-full py-3 text-sm font-medium text-cream-card bg-primary rounded-card hover:bg-moss active:bg-moss transition-colors flex items-center justify-center gap-2"
        >
          <ArrowSquareOut size={16} aria-hidden="true" />
          {t('spots.route')}
        </button>
      </div>
    </div>
  )
}
