
import React, { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ExternalLink,
  Heart,
} from 'lucide-react'
import { supabase } from './supabase'

const platforms = [
  'Twitter/X',
  'Instagram',
  'Weibo',
  'TikTok',
  'Other',
]

const privateTypes = [
  'Boun Solo Private',
  'Prem Solo Private',
  'Duo Private',
]

const emptyForm = {
  date: '',
  idol: 'Boun',
  platform: 'Instagram',
  privateType: 'Boun Solo Private',
  description: '',
  source_url: '',
}

function getToday() {
  const now = new Date()
  const offset = now.getTimezoneOffset()

  return new Date(now.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

function formatDate(value) {
  if (!value) return ''

  const date = new Date(value + 'T00:00:00')
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}/${month}/${day}`
}

export default function SocialPrivate({ isAdmin }) {
  const [socialPosts, setSocialPosts] = useState([])
  const [privateSightings, setPrivateSightings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [recordType, setRecordType] = useState('Social Media')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const [search, setSearch] = useState('')
  const [yearFilter, setYearFilter] = useState('All')
  const [monthFilter, setMonthFilter] = useState('All')
  const [personFilter, setPersonFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [platformFilter, setPlatformFilter] = useState('All')
  const [privateFilter, setPrivateFilter] = useState('All')

  async function loadRecords() {
    setLoading(true)
    setError('')

    try {
      const [socialResult, privateResult] = await Promise.all([
        supabase
          .from('social_posts')
          .select('*')
          .order('publish_date', { ascending: false }),

        supabase
          .from('private_sightings')
          .select('*')
          .order('sighting_date', { ascending: false }),
      ])

      if (socialResult.error) throw socialResult.error
      if (privateResult.error) throw privateResult.error

      setSocialPosts(socialResult.data || [])
      setPrivateSightings(privateResult.data || [])
    } catch (err) {
      setError('Unable to load records: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecords()
  }, [])

  const allRecords = useMemo(() => {
    const social = socialPosts.map(item => ({
      ...item,
      _kind: 'Social Media',
      _date: item.publish_date,
      _person: item.idol,
      _text: item.content,
    }))

    const privateItems = privateSightings.map(item => ({
      ...item,
      _kind: 'Private Sightings',
      _date: item.sighting_date,
      _person:
        item.type === 'Duo Private'
          ? 'Duo'
          : item.type.startsWith('Boun')
            ? 'Boun'
            : 'Prem',
      _text: item.description,
    }))

    return [...social, ...privateItems].sort((a, b) =>
      b._date.localeCompare(a._date)
    )
  }, [socialPosts, privateSightings])

  const years = useMemo(() => {
    return [
      ...new Set(
        allRecords.map(item => item._date?.slice(0, 4)).filter(Boolean)
      ),
    ].sort((a, b) => b.localeCompare(a))
  }, [allRecords])

  const filteredRecords = useMemo(() => {
    return allRecords.filter(item => {
      const date = new Date(item._date + 'T00:00:00')

      const matchesSearch = [
        item._text,
        item.source_url,
        item.platform,
        item.type,
      ].some(value =>
        String(value || '').toLowerCase().includes(search.toLowerCase())
      )

      return (
        matchesSearch &&
        (yearFilter === 'All' ||
          date.getFullYear().toString() === yearFilter) &&
        (monthFilter === 'All' ||
          (date.getMonth() + 1).toString() === monthFilter) &&
        (personFilter === 'All' || item._person === personFilter) &&
        (typeFilter === 'All' || item._kind === typeFilter) &&
        (item._kind !== 'Social Media' ||
          platformFilter === 'All' ||
          item.platform === platformFilter) &&
        (item._kind !== 'Private Sightings' ||
          privateFilter === 'All' ||
          item.type === privateFilter)
      )
    })
  }, [
    allRecords,
    search,
    yearFilter,
    monthFilter,
    personFilter,
    typeFilter,
    platformFilter,
    privateFilter,
  ])

  function updateForm(field, value) {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }))
  }

  function openAddForm() {
    setEditing(null)
    setRecordType('Social Media')
    setForm({
      ...emptyForm,
      date: getToday(),
    })
    setError('')
    setModalOpen(true)
  }

  function openEditForm(item) {
    setEditing({
      id: item.id,
      kind: item._kind,
    })

    setRecordType(item._kind)

    setForm({
      date: item._date || '',
      idol: item.idol || 'Boun',
      platform: item.platform || 'Instagram',
      privateType: item.type || 'Boun Solo Private',
      description: item._text || '',
      source_url: item.source_url || '',
    })

    setError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!isAdmin || saving) return

    setSaving(true)
    setError('')

    try {
      const common = {
        source_url: form.source_url.trim() || null,
      }

      let result

      if (recordType === 'Social Media') {
        const record = {
          ...common,
          publish_date: form.date,
          idol: form.idol,
          platform: form.platform,
          content: form.description.trim() || null,
        }

        result = editing
          ? await supabase
              .from('social_posts')
              .update(record)
              .eq('id', editing.id)
          : await supabase
              .from('social_posts')
              .insert([record])
      } else {
        const record = {
          ...common,
          sighting_date: form.date,
          type: form.privateType,
          description: form.description.trim() || null,
        }

        result = editing
          ? await supabase
              .from('private_sightings')
              .update(record)
              .eq('id', editing.id)
          : await supabase
              .from('private_sightings')
              .insert([record])
      }

      if (result.error) throw result.error

      setModalOpen(false)
      setEditing(null)
      await loadRecords()
    } catch (err) {
      setError('Save failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    if (!isAdmin) return

    const confirmed = window.confirm(
      `Delete this ${item._kind} record?`
    )

    if (!confirmed) return

    const table =
      item._kind === 'Social Media'
        ? 'social_posts'
        : 'private_sightings'

    const { error } = await supabase
      .from(table)
      .delete()
      .eq('id', item.id)

    if (error) {
      setError('Delete failed: ' + error.message)
      return
    }

    await loadRecords()
  }

  return (
    <div className="social-private-page">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">BEHIND THE MOMENTS</div>
          <h1>Social <em>& Private</em></h1>
          <p className="welcome-text">
            Social updates and memorable moments in one timeline.
          </p>
        </div>

        {isAdmin && (
          <button
            className="primary-button"
            onClick={openAddForm}
          >
            <Plus size={17} />
            Add Record
          </button>
        )}
      </div>

      <div className="schedule-filters">
        <div className="schedule-search">
          <Search size={17} />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search records..."
          />
        </div>

        <select
          value={yearFilter}
          onChange={event => setYearFilter(event.target.value)}
        >
          <option value="All">All Years</option>
          {years.map(year => (
            <option key={year} value={year}>
              {year}
            </option>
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
          <option value="All">All People</option>
          <option value="Boun">Boun</option>
          <option value="Prem">Prem</option>
          <option value="Duo">Duo</option>
        </select>

        <select
          value={typeFilter}
          onChange={event => setTypeFilter(event.target.value)}
        >
          <option value="All">All Types</option>
          <option value="Social Media">Social Media</option>
          <option value="Private Sightings">Private Sightings</option>
        </select>

        {typeFilter !== 'Private Sightings' && (
          <select
            value={platformFilter}
            onChange={event => setPlatformFilter(event.target.value)}
          >
            <option value="All">All Platforms</option>
            {platforms.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        )}

        {typeFilter !== 'Social Media' && (
          <select
            value={privateFilter}
            onChange={event => setPrivateFilter(event.target.value)}
          >
            <option value="All">All Private Types</option>
            {privateTypes.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="empty-state">Loading records...</div>
      ) : filteredRecords.length === 0 ? (
        <div className="empty-state large-empty">
          <Heart size={28} />
          <h3>No records yet</h3>
          <p>
            Social media posts and private sightings will appear here.
          </p>
        </div>
      ) : (
        <div className="schedule-list">
          {filteredRecords.map(item => (
            <article
              className="schedule-card"
              key={`${item._kind}-${item.id}`}
            >
              <div className="schedule-date">
                {formatDate(item._date)}
              </div>

              <div className="schedule-info">
                <div className="schedule-card-top">
<span className={`schedule-category ${
  item._kind === 'Social Media' ? 'tag-social' : 'tag-private'
}`}>
  {item._kind}
</span>

<span className={`schedule-participant ${
  item._person === 'Boun'
    ? 'tag-boun'
    : item._person === 'Prem'
      ? 'tag-prem'
      : 'tag-duo'
}`}>
  {item._kind === 'Social Media'
    ? `${item.idol} · ${item.platform}`
    : item.type}
</span>
                </div>

                {item._text && (
                  <p className="schedule-notes">
                    {item._text}
                  </p>
                )}

                {item.source_url && (
                  <a
                    className="source-link"
                    href={item.source_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={14} />
                    View Source
                  </a>
                )}
              </div>

              {isAdmin && (
                <div className="schedule-actions">
                  <button
                    className="outline-button"
                    onClick={() => openEditForm(item)}
                    aria-label="Edit record"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    className="outline-button"
                    onClick={() => handleDelete(item)}
                    aria-label="Delete record"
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
          <form
            className="schedule-modal"
            onSubmit={handleSubmit}
          >
            <div className="modal-header">
              <h2>{editing ? 'Edit Record' : 'Add Record'}</h2>

              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="schedule-form-fields">
              {!editing && (
                <label>
                  Record Type
                  <select
                    value={recordType}
                    onChange={event => {
                      setRecordType(event.target.value)
                      setForm({
                        ...emptyForm,
                        date: getToday(),
                      })
                    }}
                  >
                    <option value="Social Media">Social Media</option>
                    <option value="Private Sightings">
                      Private Sightings
                    </option>
                  </select>
                </label>
              )}

              <label>
                Date *
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={event =>
                    updateForm('date', event.target.value)
                  }
                />
              </label>

              {recordType === 'Social Media' ? (
                <>
                  <label>
                    Publisher *
                    <select
                      value={form.idol}
                      onChange={event =>
                        updateForm('idol', event.target.value)
                      }
                    >
                      <option value="Boun">Boun</option>
                      <option value="Prem">Prem</option>
                    </select>
                  </label>

                  <label>
                    Platform *
                    <select
                      value={form.platform}
                      onChange={event =>
                        updateForm('platform', event.target.value)
                      }
                    >
                      {platforms.map(item => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <label>
                  Private Type *
                  <select
                    value={form.privateType}
                    onChange={event =>
                      updateForm('privateType', event.target.value)
                    }
                  >
                    {privateTypes.map(item => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label>
                Description
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={event =>
                    updateForm('description', event.target.value)
                  }
                  placeholder="Write a description..."
                />
              </label>

              <label>
                Source URL
                <input
                  type="url"
                  value={form.source_url}
                  onChange={event =>
                    updateForm('source_url', event.target.value)
                  }
                  placeholder="https://..."
                />
              </label>

              {error && (
                <div className="error-message">{error}</div>
              )}
            </div>

            <div className="schedule-form-actions">
              <button
                type="button"
                className="outline-button"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Record'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
