
import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import {
  ChevronLeft,
  ChevronRight,
  X,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react'

const categoryColors = {
  Work: 'calendar-event-work',
  Flight: 'calendar-event-flight',
  Social: 'calendar-event-social',
  Private: 'calendar-event-private',
}

const categoryLabels = {
  Work: 'Work',
  Flight: 'Flight',
  Social: 'Social',
  Private: 'Private',
}

function getLocalDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value) {
  if (!value) return ''

  const date = new Date(value + 'T00:00:00')

  const weekdays = [
    '星期日',
    '星期一',
    '星期二',
    '星期三',
    '星期四',
    '星期五',
    '星期六',
  ]

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}/${month}/${day} ${weekdays[date.getDay()]}`
}

function formatTime(value) {
  return value ? value.slice(0, 5) : ''
}

function formatExternalUrl(value) {
  if (!value) return ''

  const url = value.trim()

  if (/^https?:\/\//i.test(url)) {
    return url
  }

  return `https://${url}`
}

function getDatesInRange(start, end) {
  if (!start) return []

  const dates = []
  const startDate = new Date(start + 'T00:00:00')
  const endDate = new Date((end && end >= start ? end : start) + 'T00:00:00')

  const current = new Date(startDate)

  while (current <= endDate) {
    dates.push(getLocalDate(current))
    current.setDate(current.getDate() + 1)
  }

  return dates
}

export default function Calendar() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // All categories are visible by default
  const [visibleCategories, setVisibleCategories] = useState([
    'Work',
    'Flight',
    'Social',
    'Private',
  ])

  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedEventId, setSelectedEventId] = useState(null)

  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const monthName = month.toLocaleString('en-US', { month: 'long' })
  const firstDay = new Date(year, monthIndex, 1).getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()

  useEffect(() => {
    async function loadCalendarEvents() {
      setLoading(true)
      setError('')

      try {
        const [workResult, socialResult, privateResult] =
          await Promise.all([
            supabase
              .from('schedules')
              .select('*')
              .order('event_date', { ascending: true }),

            supabase
              .from('social_posts')
              .select('*')
              .order('publish_date', { ascending: true }),

            supabase
              .from('private_sightings')
              .select('*')
              .order('sighting_date', { ascending: true }),
          ])

        if (workResult.error) throw workResult.error
        if (socialResult.error) throw socialResult.error
        if (privateResult.error) throw privateResult.error

        const workEvents = (workResult.data || []).map(item => {
          const isFlight = item.category === 'Flight'

          return {
            id: `work-${item.id}`,
            date: item.event_date,
            endDate: item.end_date || item.event_date,
            time: item.event_time,
            category: isFlight ? 'Flight' : 'Work',
            categoryName: item.category,
            person: item.participants,
            title: isFlight ? 'Flight' : item.title,
            location: item.location,
            notes: item.notes,
            sourceUrl: item.event_url || '',
          }
        })

        const socialEvents = (socialResult.data || []).map(item => ({
          id: `social-${item.id}`,
          date: item.publish_date,
          endDate: item.publish_date,
          time: '',
          category: 'Social',
          categoryName: 'Social Media',
          person: item.idol,
          title: item.content || item.platform || 'Social Media',
          location: '',
          notes: item.platform || '',
          sourceUrl: item.source_url,
        }))

        const privateEvents = (privateResult.data || []).map(item => ({
          id: `private-${item.id}`,
          date: item.sighting_date,
          endDate: item.sighting_date,
          time: '',
          category: 'Private',
          categoryName: 'Private Sightings',
          person:
            item.type === 'Duo Private'
              ? 'Duo'
              : (item.type || '').startsWith('Boun')
                ? 'Boun'
                : 'Prem',
          title: item.description || item.type,
          location: '',
          notes: item.description || '',
          sourceUrl: item.source_url,
        }))

        const allEvents = [
          ...workEvents,
          ...socialEvents,
          ...privateEvents,
        ]
          .filter(item => item.date)
          .sort((a, b) => {
            const dateCompare = a.date.localeCompare(b.date)
            if (dateCompare !== 0) return dateCompare
            return (a.time || '').localeCompare(b.time || '')
          })

        setEvents(allEvents)
      } catch (err) {
        setError('Unable to load calendar: ' + err.message)
      } finally {
        setLoading(false)
      }
    }

    loadCalendarEvents()
  }, [])

  // Filter events according to selected categories
  const visibleEvents = useMemo(() => {
    return events.filter(event =>
      visibleCategories.includes(event.category)
    )
  }, [events, visibleCategories])

  // Put continuous work events on every date in their date range.
  // Each event remains one original record with one unique ID.
  const eventsByDate = useMemo(() => {
    return visibleEvents.reduce((result, event) => {
      const dates = getDatesInRange(event.date, event.endDate)

      dates.forEach(date => {
        if (!result[date]) result[date] = []
        result[date].push(event)
      })

      return result
    }, {})
  }, [visibleEvents])

  const selectedEvents = selectedDate
    ? eventsByDate[selectedDate] || []
    : []

  const selectedEvent = selectedEventId
    ? visibleEvents.find(item => item.id === selectedEventId)
    : null

  function toggleCategory(category) {
    setVisibleCategories(current =>
      current.includes(category)
        ? current.filter(item => item !== category)
        : [...current, category]
    )
  }

  function changeMonth(step) {
    setMonth(new Date(year, monthIndex + step, 1))
  }

  function openDate(date) {
    setSelectedDate(date)
    setSelectedEventId(null)
  }

  function closeDetails() {
    setSelectedDate(null)
    setSelectedEventId(null)
  }

  function backToList() {
    setSelectedEventId(null)
  }

  return (
    <div className="calendar-page">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">ALL THE LITTLE MOMENTS</div>
          <h1>Our <em>Calendar</em></h1>
          <p className="welcome-text">
            Every schedule, update and memory in one place.
          </p>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="calendar-card">
        <div className="calendar-toolbar">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft size={19} />
          </button>

          <h3>{monthName} {year}</h3>

          <button
            type="button"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
          >
            <ChevronRight size={19} />
          </button>
        </div>

        {loading ? (
          <div className="empty-state large-empty">
            <p>Loading calendar...</p>
          </div>
        ) : (
          <>
            <div className="calendar-grid calendar-full-grid">
              {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(day => (
                <div className="weekday" key={day}>
                  {day}
                </div>
              ))}

              {Array.from({ length: firstDay }).map((_, i) => (
                <div
                  className="calendar-day blank"
                  key={`blank-${i}`}
                />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const date = getLocalDate(
                  new Date(year, monthIndex, day)
                )
                const dayEvents = eventsByDate[date] || []
                const isToday = date === getLocalDate(new Date())

                return (
                  <button
                    type="button"
                    className={[
                      'calendar-day',
                      'calendar-day-button',
                      isToday ? 'today' : '',
                      selectedDate === date ? 'selected' : '',
                    ].filter(Boolean).join(' ')}
                    key={date}
                    onClick={() => openDate(date)}
                  >
                    <span className="calendar-day-number">{day}</span>

                    <div className="calendar-day-events">
                      {dayEvents.map(event => (
                        <div
                          className={`calendar-event ${categoryColors[event.category]}`}
                          key={event.id}
                          title={`${event.person} · ${event.title}`}
                        >
                          {event.title}
                        </div>
                      ))}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Clickable category filters */}
            <div className="calendar-legend">
              {Object.keys(categoryLabels).map(category => {
                const isActive = visibleCategories.includes(category)

                return (
                  <button
                    type="button"
                    key={category}
                    className={`calendar-filter ${categoryColors[category]} ${isActive ? 'active' : 'inactive'}`}
                    onClick={() => toggleCategory(category)}
                    aria-pressed={isActive}
                    title={isActive ? `Hide ${categoryLabels[category]}` : `Show ${categoryLabels[category]}`}
                  >
                    <i
                      className={`calendar-legend-dot ${categoryColors[category]}`}
                    />
                    {categoryLabels[category]}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Calendar overlay */}
      {selectedDate && (
        <div className="calendar-modal-overlay">
          <div
            className="calendar-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Calendar records"
          >
            <div className="calendar-modal-header">
              <div>
                <div className="eyebrow">
                  {selectedEvent ? 'RECORD DETAILS' : 'DAILY RECORDS'}
                </div>

                <h2>{formatDate(selectedDate)}</h2>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={closeDetails}
                aria-label="Close calendar details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="calendar-modal-content">
              {selectedEvent ? (
                <>
                  {selectedEvents.length > 1 && (
                    <button
                      type="button"
                      className="calendar-back-button"
                      onClick={backToList}
                    >
                      <ArrowLeft size={16} />
                      Back to records
                    </button>
                  )}

                  <CalendarEventDetail event={selectedEvent} />
                </>
              ) : selectedEvents.length === 0 ? (
                <div className="empty-state">
                  <p>No records on this day.</p>
                </div>
              ) : selectedEvents.length === 1 ? (
                <CalendarEventDetail event={selectedEvents[0]} />
              ) : (
                <>
                  <p className="calendar-modal-count">
                    {selectedEvents.length} records on this day
                  </p>

                  <div className="calendar-selected-list">
                    {selectedEvents.map(event => (
                      <button
                        type="button"
                        className="calendar-selected-item"
                        key={event.id}
                        onClick={() => setSelectedEventId(event.id)}
                      >
                        <span
                          className={`calendar-event-marker ${categoryColors[event.category]}`}
                        />

                        <span className="calendar-selected-item-text">
                          <strong>{event.title}</strong>

                          <small>
                            {event.time
                              ? `${formatTime(event.time)} · `
                              : ''}
                            {event.person} · {event.categoryName}
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CalendarEventDetail({ event }) {
  return (
    <article className="calendar-event-detail">
      <h3>{event.title}</h3>

      <div className="calendar-detail-meta">
        <span className={`calendar-detail-person ${
          event.person === 'Boun'
            ? 'person-boun'
            : event.person === 'Prem'
              ? 'person-prem'
              : 'person-duo'
        }`}>
          {event.person}
        </span>

        <span
          className={`calendar-detail-category ${categoryColors[event.category]}`}
        >
          {event.categoryName}
        </span>
      </div>

      {event.time && (
        <p className="calendar-detail-secondary">
          {formatTime(event.time)}
        </p>
      )}

      {event.location && (
        <p className="calendar-detail-secondary">
          {event.location}
        </p>
      )}

      {event.notes && event.category === 'Flight' && (
        <p className="calendar-detail-secondary">
          {event.notes}
        </p>
      )}

      {event.sourceUrl && (
        <a
          className="source-link"
          href={formatExternalUrl(event.sourceUrl)}
          target="_blank"
          rel="noopener noreferrer"
          style={
            event.category === 'Work' || event.category === 'Flight'
              ? {
                  fontSize: '11px',
                  fontWeight: 400,
                  wordBreak: 'break-all',
                }
              : undefined
          }
        >
          {event.category === 'Work' || event.category === 'Flight'
            ? event.sourceUrl
            : (
              <>
                <ExternalLink size={14} />
                View Source
              </>
            )}
        </a>
      )}
    </article>
  )
}
