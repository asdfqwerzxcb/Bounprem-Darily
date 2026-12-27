
import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react'

const categories = [
  'Fan Meeting',
  'Business',
  'Filming',
  'Media',
  'Other',
  'Flight',
]

const participants = ['Boun', 'Prem', 'BounPrem']

const emptyForm = {
  event_date: '',
  end_date: '',
  event_time: '',
  category: 'Fan Meeting',
  title: '',
  location: '',
  participants: 'BounPrem',
  notes: '',
  event_url: '',
}

function formatDate(value) {
  if (!value) return ''

  const [year, month, day] = value.split('-')
  return `${year}/${month}/${day}`
}

function formatDateRange(start, end) {
  if (!start) return ''

  if (!end || end === start) {
    return formatDate(start)
  }

  return `${formatDate(start)} – ${formatDate(end)}`
}

function formatExternalUrl(value) {
  if (!value) return ''

  const url = value.trim()

  if (/^https?:\/\//i.test(url)) {
    return url
  }

  return `https://${url}`
}

export default function WorkSchedules({ isAdmin }) {
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const [search, setSearch] = useState('')
  const [yearFilter, setYearFilter] = useState('All')
  const [monthFilter, setMonthFilter] = useState('All')
  const [personFilter, setPersonFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')

  async function loadSchedules() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .order('event_date', { ascending: false })

    if (error) {
      setError('Unable to load schedules: ' + error.message)
      setSchedules([])
    } else {
      setSchedules(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadSchedules()
  }, [])

  const years = useMemo(() => {
    return [...new Set(
      schedules.map(item => item.event_date?.slice(0, 4)).filter(Boolean)
    )].sort((a, b) => b.localeCompare(a))
  }, [schedules])

  const filteredSchedules = useMemo(() => {
    return schedules.filter(item => {
      const date = new Date(item.event_date + 'T00:00:00')

      const matchesSearch = [
        item.title,
        item.notes,
        item.location,
        item.category,
        item.event_url,
      ].some(value =>
        String(value || '').toLowerCase().includes(search.toLowerCase())
      )

      return (
        matchesSearch &&
        (yearFilter === 'All' || date.getFullYear().toString() === yearFilter) &&
        (monthFilter === 'All' || (date.getMonth() + 1).toString() === monthFilter) &&
        (personFilter === 'All' || item.participants === personFilter) &&
        (categoryFilter === 'All' || item.category === categoryFilter)
      )
    })
  }, [
    schedules,
    search,
    yearFilter,
    monthFilter,
    personFilter,
    categoryFilter,
  ])

  function openAddForm() {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setModalOpen(true)
  }

  function openEditForm(item) {
    setEditingId(item.id)

    setForm({
      event_date: item.event_date || '',
      end_date: item.end_date || '',
      event_time: item.event_time || '',
      category: item.category || 'Fan Meeting',
      title: item.title || '',
      location: item.location || '',
      participants: item.participants || 'BounPrem',
      notes: item.notes || '',
      event_url: item.event_url || '',
    })

    setError('')
    setModalOpen(true)
  }

  function updateForm(field, value) {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!isAdmin || saving) return

    setSaving(true)
    setError('')

    try {
      const isFlight = form.category === 'Flight'

      if (
        !form.event_date ||
        (!isFlight && !form.title.trim())
      ) {
        setError('Please complete the required fields.')
        return
      }

      if (form.end_date && form.end_date < form.event_date) {
        setError('End Date cannot be earlier than Start Date.')
        return
      }

      const record = {
        event_date: form.event_date,
        end_date: form.end_date || null,
        event_time: isFlight ? null : (form.event_time || null),
        category: form.category,
        title: isFlight ? 'Flight' : form.title.trim(),
        location: isFlight ? null : (form.location.trim() || null),
        participants: form.participants,
        notes: form.notes.trim() || null,
        event_url: form.event_url.trim() || null,
      }

      const result = editingId
        ? await supabase
            .from('schedules')
            .update(record)
            .eq('id', editingId)
        : await supabase
            .from('schedules')
            .insert([record])

      if (result.error) throw result.error

      setModalOpen(false)
      setForm(emptyForm)
      setEditingId(null)

      await loadSchedules()
    } catch (err) {
      setError('Save failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    if (!isAdmin) return

    const confirmed = window.confirm(
      `Delete "${item.title}" on ${item.event_date}?`
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('schedules')
      .delete()
      .eq('id', item.id)

    if (error) {
      setError('Delete failed: ' + error.message)
      return
    }

    await loadSchedules()
  }

  return (
    <div className="work-schedules-page">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">THEIR PROFESSIONAL JOURNEY</div>
          <h1>Work <em>Schedules</em></h1>
          <p className="welcome-text">
            Every appearance, project and special event.
          </p>
        </div>

        {isAdmin && (
          <button className="primary-button" onClick={openAddForm}>
            <Plus size={17} /> Add Schedule
          </button>
        )}
      </div>

      <div className="schedule-filters">
        <div className="schedule-search">
          <Search size={17} />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search schedules..."
          />
        </div>

        <select
          value={yearFilter}
          onChange={event => setYearFilter(event.target.value)}
        >
          <option value="All">All Years</option>
          {years.map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>

        <select
          value={monthFilter}
          onChange={event => setMonthFilter(event.target.value)}
        >
          <option value="All">All Months</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={String(i + 1)}>
              {new Date(2000, i, 1).toLocaleString('en-US', {
                month: 'long',
              })}
            </option>
          ))}
        </select>

        <select
          value={personFilter}
          onChange={event => setPersonFilter(event.target.value)}
        >
          <option value="All">All Participants</option>
          {participants.map(person => (
            <option key={person} value={person}>{person}</option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={event => setCategoryFilter(event.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="empty-state large-empty">
          <p>Loading schedules...</p>
        </div>
      ) : filteredSchedules.length === 0 ? (
        <div className="empty-state large-empty">
          <p>No schedules found</p>
          <span>
            {schedules.length === 0
              ? 'Your work schedules will appear here.'
              : 'Try changing your filters or search.'}
          </span>
        </div>
      ) : (
        <div className="schedule-list">
          {filteredSchedules.map(item => (
            <article className="schedule-card" key={item.id}>
              <div className="schedule-date">
                {formatDateRange(item.event_date, item.end_date)}
                {item.event_time && item.category !== 'Flight' && (
                  <> · {item.event_time.slice(0, 5)} GMT+8</>
                )}
              </div>

              <div className="schedule-info">
                <div className="schedule-card-top">
                  <span className={`schedule-category ${
                    item.category === 'Flight' ? 'tag-flight' : 'tag-work'
                  }`}>
                    {item.category === 'Flight' ? '✈ Flight' : item.category}
                  </span>

                  <span className={`schedule-participant ${
                    item.participants === 'Boun'
                      ? 'tag-boun'
                      : item.participants === 'Prem'
                        ? 'tag-prem'
                        : 'tag-duo'
                  }`}>
                    {item.participants}
                  </span>
                </div>

                <h3 className="schedule-title">
                  {item.category === 'Flight' ? 'Flight' : item.title}
                </h3>

                {item.category === 'Flight' ? (
                  item.notes && (
                    <p className="schedule-notes">{item.notes}</p>
                  )
                ) : (
                  <>
                    {item.location && (
                      <p className="schedule-detail">{item.location}</p>
                    )}

                    {item.notes && (
                      <p className="schedule-notes">{item.notes}</p>
                    )}
                  </>
                )}

                {item.event_url && (
                  <a
                    className="schedule-link"
                    href={formatExternalUrl(item.event_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: '11px',
                      fontWeight: 400,
                      wordBreak: 'break-all',
                    }}
                  >
                    {item.event_url}
                  </a>
                )}
              </div>

              {isAdmin && (
                <div className="schedule-actions">
                  <button
                    className="outline-button"
                    onClick={() => openEditForm(item)}
                    aria-label="Edit schedule"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    className="outline-button"
                    onClick={() => handleDelete(item)}
                    aria-label="Delete schedule"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {modalOpen && isAdmin && (
        <div className="schedule-modal-overlay">
          <form className="schedule-modal" onSubmit={handleSubmit}>
            <div className="modal-header">
              <h2>{editingId ? 'Edit Schedule' : 'Add Schedule'}</h2>

              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="schedule-form-fields">
              <label>
                Start Date *
                <input
                  type="date"
                  value={form.event_date}
                  onChange={event => {
                    const value = event.target.value
                    updateForm('event_date', value)

                    if (form.end_date && form.end_date < value) {
                      updateForm('end_date', '')
                    }
                  }}
                  required
                />
              </label>

              <label>
                End Date (Optional)
                <input
                  type="date"
                  value={form.end_date}
                  min={form.event_date || undefined}
                  onChange={event =>
                    updateForm('end_date', event.target.value)
                  }
                />
              </label>

              <label>
                Category *
                <select
                  value={form.category}
                  onChange={event =>
                    updateForm('category', event.target.value)
                  }
                >
                  {categories.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Participants *
                <select
                  value={form.participants}
                  onChange={event =>
                    updateForm('participants', event.target.value)
                  }
                  required
                >
                  {participants.map(person => (
                    <option key={person} value={person}>
                      {person}
                    </option>
                  ))}
                </select>
              </label>

              {form.category !== 'Flight' && (
                <>
                  <label>
                    Event Title *
                    <input
                      type="text"
                      value={form.title}
                      onChange={event =>
                        updateForm('title', event.target.value)
                      }
                      placeholder="Enter event title"
                      required
                    />
                  </label>

                  <label>
                    Time
                    <input
                      type="time"
                      value={form.event_time}
                      onChange={event =>
                        updateForm('event_time', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    Location
                    <input
                      type="text"
                      value={form.location}
                      onChange={event =>
                        updateForm('location', event.target.value)
                      }
                      placeholder="Enter location"
                    />
                  </label>
                </>
              )}

              <label>
                Link (Optional)
                <input
                  type="text"
                  value={form.event_url}
                  onChange={event =>
                    updateForm('event_url', event.target.value)
                  }
                  placeholder="https://..."
                />
              </label>

              <label>
                Notes / Remarks
                <textarea
                  value={form.notes}
                  onChange={event =>
                    updateForm('notes', event.target.value)
                  }
                  placeholder={
                    form.category === 'Flight'
                      ? 'e.g. Flying to Korea'
                      : 'Additional notes'
                  }
                  rows={3}
                />
              </label>
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="schedule-form-actions">
              <button
                type="button"
                className="outline-button"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Schedule'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
