
import React, { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Pencil, Trash2, X, ExternalLink, Heart } from 'lucide-react'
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
  return new Date(value + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getPublicImage(path) {
  return supabase.storage
    .from('diary-images')
    .getPublicUrl(path).data.publicUrl
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const objectUrl = URL.createObjectURL(file)

    image.onload = () => {
      const maxSize = 1600
      const scale = Math.min(
        1,
        maxSize / Math.max(image.width, image.height)
      )

      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)

      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      canvas.toBlob(
        blob => {
          URL.revokeObjectURL(objectUrl)

          if (!blob) {
            reject(new Error('Image compression failed.'))
            return
          }

          resolve(
            new File(
              [blob],
              `${Date.now()}.webp`,
              { type: 'image/webp' }
            )
          )
        },
        'image/webp',
        0.82
      )
    }

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Unable to read image.'))
    }

    image.src = objectUrl
  })
}

async function uploadImages(files, folder) {
  const paths = []

  for (const originalFile of files) {
    const file = await compressImage(originalFile)
    const path = `${folder}/${Date.now()}-${Math.random()
      .toString(36).slice(2)}.webp`

    const { error } = await supabase.storage
      .from('diary-images')
      .upload(path, file, {
        contentType: 'image/webp',
        upsert: false,
      })

    if (error) throw error
    paths.push(path)
  }

  return paths
}

export default function SocialPrivate({ isAdmin }) {
  const [socialPosts, setSocialPosts] = useState([])
  const [privateSightings, setPrivateSightings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [detailRecord, setDetailRecord] = useState(null)
  const [recordType, setRecordType] = useState('Social Media')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [selectedFiles, setSelectedFiles] = useState([])
  const [currentImages, setCurrentImages] = useState([])
  const [removedImages, setRemovedImages] = useState([])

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

    if (socialResult.error || privateResult.error) {
      setError(
        'Unable to load records: ' +
        (socialResult.error || privateResult.error).message
      )
    } else {
      setSocialPosts(socialResult.data || [])
      setPrivateSightings(privateResult.data || [])
    }

    setLoading(false)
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
      _person: item.type === 'Duo Private' ? 'Duo' :
        item.type.startsWith('Boun') ? 'Boun' : 'Prem',
      _text: item.description,
    }))

    return [...social, ...privateItems].sort((a, b) =>
      b._date.localeCompare(a._date)
    )
  }, [socialPosts, privateSightings])

  const years = useMemo(() => {
    return [...new Set(
      allRecords.map(item => item._date?.slice(0, 4)).filter(Boolean)
    )].sort((a, b) => b.localeCompare(a))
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
    allRecords, search, yearFilter, monthFilter,
    personFilter, typeFilter, platformFilter, privateFilter,
  ])

  function updateForm(field, value) {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  function openAddForm() {
    setEditing(null)
    setRecordType('Social Media')
    setForm({ ...emptyForm, date: getToday() })
    setSelectedFiles([])
    setCurrentImages([])
    setRemovedImages([])
    setError('')
    setModalOpen(true)
  }

  function openEditForm(item) {
    setEditing({ id: item.id, kind: item._kind })
    setRecordType(item._kind)

    setForm({
      date: item._date || '',
      idol: item.idol || 'Boun',
      platform: item.platform || 'Instagram',
      privateType: item.type || 'Boun Solo Private',
      description: item._text || '',
      source_url: item.source_url || '',
    })

    setSelectedFiles([])
    setCurrentImages(item.image_paths || [])
    setRemovedImages([])
    setError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!isAdmin || saving) return

    setSaving(true)
    setError('')

    try {
      const folder = recordType === 'Social Media'
        ? 'social'
        : 'private'

      const newPaths = await uploadImages(selectedFiles, folder)
      const imagePaths = [...currentImages, ...newPaths]

      const common = {
        source_url: form.source_url.trim() || null,
        image_paths: imagePaths,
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
          ? await supabase.from('social_posts')
              .update(record).eq('id', editing.id)
          : await supabase.from('social_posts').insert([record])
      } else {
        const record = {
          ...common,
          sighting_date: form.date,
          type: form.privateType,
          description: form.description.trim() || null,
        }

        result = editing
          ? await supabase.from('private_sightings')
              .update(record).eq('id', editing.id)
          : await supabase.from('private_sightings').insert([record])
      }

      if (result.error) throw result.error

      if (removedImages.length) {
        await supabase.storage
          .from('diary-images')
          .remove(removedImages)
      }

      setModalOpen(false)
      setEditing(null)
      await loadRecords()
    } catch (err) {
      setError('Save failed: ' + err.message)
    }

    setSaving(false)
  }

  async function handleDelete(item) {
    if (!isAdmin) return

    const confirmed = window.confirm(
      `Delete this ${item._kind} record?`
    )

    if (!confirmed) return

    const table = item._kind === 'Social Media'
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

    if (item.image_paths?.length) {
      await supabase.storage
        .from('diary-images')
        .remove(item.image_paths)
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
          <button className="primary-button" onClick={openAddForm}>
            <Plus size={17} /> Add Record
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

        <select value={yearFilter}
          onChange={event => setYearFilter(event.target.value)}>
          <option value="All">All Years</option>
          {years.map(year =>
            <option key={year} value={year}>{year}</option>
          )}
        </select>

        <select value={monthFilter}
          onChange={event => setMonthFilter(event.target.value)}>
          <option value="All">All Months</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={String(i + 1)}>
              {new Date(2000, i, 1).toLocaleString('en-US', {
                month: 'long',
              })}
            </option>
          ))}
        </select>

        <select value={personFilter}
          onChange={event => setPersonFilter(event.target.value)}>
          <option value="All">All People</option>
          <option value="Boun">Boun</option>
          <option value="Prem">Prem</option>
          <option value="Duo">Duo</option>
        </select>

        <select value={typeFilter}
          onChange={event => setTypeFilter(event.target.value)}>
          <option value="All">All Types</option>
          <option value="Social Media">Social Media</option>
          <option value="Private Sightings">Private Sightings</option>
        </select>

        {typeFilter !== 'Private Sightings' && (
          <select value={platformFilter}
            onChange={event => setPlatformFilter(event.target.value)}>
            <option value="All">All Platforms</option>
            {platforms.map(item =>
              <option key={item} value={item}>{item}</option>
            )}
          </select>
        )}

        {typeFilter !== 'Social Media' && (
          <select value={privateFilter}
            onChange={event => setPrivateFilter(event.target.value)}>
            <option value="All">All Private Types</option>
            {privateTypes.map(item =>
              <option key={item} value={item}>{item}</option>
            )}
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
          <p>Social media posts and private sightings will appear here.</p>
        </div>
      ) : (

<div className="schedule-list">
  {filteredRecords.map(item => (
<article
  className="schedule-card"
  key={`${item._kind}-${item.id}`}
  onClick={() => setDetailRecord(item)}
  style={{ cursor: 'pointer' }}
>
      <div className="schedule-date">
        {formatDate(item._date)}
      </div>

      <div className="schedule-info">
        <div className="schedule-card-top">
          <span className="schedule-category">
            {item._kind}
          </span>
          <span className="schedule-participant">
            {item._kind === 'Social Media'
              ? `${item.idol} · ${item.platform}`
              : item.type}
          </span>
        </div>

        {item._text && (
          <p className="schedule-notes">{item._text}</p>
        )}



        {item.source_url && (
          <a
            className="source-link"
            href={item.source_url}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={14} /> View Source
          </a>
        )}
      </div>

      {isAdmin && (
        <div className="schedule-actions">
          <button
            className="outline-button"
            onClick={event => {
  event.stopPropagation()
  openEditForm(item)
}}
            aria-label="Edit record"
          >
            <Pencil size={15} />
          </button>
          <button
            className="outline-button"
           onClick={event => {
  event.stopPropagation()
  handleDelete(item)
}}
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
          <form className="schedule-modal" onSubmit={handleSubmit}>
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

            {!editing && (
              <label>
                Record Type
                <select
                  value={recordType}
                  onChange={event => {
                    setRecordType(event.target.value)
                    setForm({ ...emptyForm, date: getToday() })
                    setSelectedFiles([])
                    setCurrentImages([])
                  }}
                >
                  <option value="Social Media">Social Media</option>
                  <option value="Private Sightings">Private Sightings</option>
                </select>
              </label>
            )}

            <label>
              Date *
              <input
                type="date"
                required
                value={form.date}
                onChange={event => updateForm('date', event.target.value)}
              />
            </label>

            {recordType === 'Social Media' ? (
              <>
                <label>
                  Publisher *
                  <select
                    value={form.idol}
                    onChange={event => updateForm('idol', event.target.value)}
                  >
                    <option value="Boun">Boun</option>
                    <option value="Prem">Prem</option>
                  </select>
                </label>

                <label>
                  Platform *
                  <select
                    value={form.platform}
                    onChange={event => updateForm('platform', event.target.value)}
                  >
                    {platforms.map(item =>
                      <option key={item} value={item}>{item}</option>
                    )}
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
                  {privateTypes.map(item =>
                    <option key={item} value={item}>{item}</option>
                  )}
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
                onChange={event => updateForm('source_url', event.target.value)}
                placeholder="https://..."
              />
            </label>

            <label>
            Photos
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={event =>
                  setSelectedFiles(Array.from(event.target.files || []))
                }
              />
            </label>

            {currentImages.length > 0 && (
              <div className="social-image-grid">
                {currentImages.map(path => (
                  <div className="editable-image" key={path}>
                    <img src={getPublicImage(path)} alt="" />
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => {
                        setCurrentImages(previous =>
                          previous.filter(item => item !== path)
                        )
                        setRemovedImages(previous => [...previous, path])
                      }}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {selectedFiles.length > 0 && (
              <p>{selectedFiles.length} new image(s) selected.</p>
            )}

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

      {detailRecord && (
        <div
          className="schedule-modal-overlay"
          onClick={() => setDetailRecord(null)}
        >
          <div
            className="schedule-modal"
            onClick={event => event.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Record Details</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setDetailRecord(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="schedule-info">
              <div className="schedule-card-top">
                <span className="schedule-category">
                  {detailRecord._kind}
                </span>
                <span className="schedule-participant">
                  {detailRecord._kind === 'Social Media'
                    ? `${detailRecord.idol} · ${detailRecord.platform}`
                    : detailRecord.type}
                </span>
              </div>

              <h3>{formatDate(detailRecord._date)}</h3>

              {detailRecord._text && (
                <p className="schedule-notes">
                  {detailRecord._text}
                </p>
              )}

              {detailRecord.image_paths?.length > 0 && (
                <div className="social-image-grid">
                  {detailRecord.image_paths.map(path => (
                    <a
                      key={path}
                      href={getPublicImage(path)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <img src={getPublicImage(path)} alt="" />
                    </a>
                  ))}
                </div>
              )}

              {detailRecord.source_url && (
                <a
                  className="source-link"
                  href={detailRecord.source_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={14} /> View Source
                </a>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
