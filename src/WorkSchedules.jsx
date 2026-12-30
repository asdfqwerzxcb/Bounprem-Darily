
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

const categoryLabels = {
  'Fan Meeting': 'FM',
  Business: '商务',
  Filming: '拍摄',
  Media: '公开活动',
  Other: '其他',
  Flight: '✈️',
}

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
      setError('行程加载失败：' + error.message)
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
        setError('请填写必填项目。')
        return
      }

      if (form.end_date && form.end_date < form.event_date) {
        setError('结束日期不能早于开始日期。')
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
      setError('保存失败：' + err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    if (!isAdmin) return

    const confirmed = window.confirm(
      `确定删除 ${item.title}（${item.event_date}）这条记录吗？`
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('schedules')
      .delete()
      .eq('id', item.id)

    if (error) {
      setError('删除失败：' + error.message)
      return
    }

    await loadSchedules()
  }

  return (
    <div className="work-schedules-page">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">THEIR PROFESSIONAL JOURNEY</div>
          <h1>行程</h1>
          <p className="welcome-text">
            Keeping Track of Every Public Appearance, Project & Special Schedule.
          </p>
        </div>

        {isAdmin && (
          <button className="primary-button" onClick={openAddForm}>
            <Plus size={17} /> 添加行程
          </button>
        )}
      </div>

      <div className="schedule-filters">
        <div className="schedule-search">
          <Search size={17} />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="搜索行程..."
          />
        </div>

        <select
          value={yearFilter}
          onChange={event => setYearFilter(event.target.value)}
        >
          <option value="All">全部年份</option>
          {years.map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>

        <select
          value={monthFilter}
          onChange={event => setMonthFilter(event.target.value)}
        >
          <option value="All">全部月份</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={String(i + 1)}>
              {i + 1}月
            </option>
          ))}
        </select>

        <select
          value={personFilter}
          onChange={event => setPersonFilter(event.target.value)}
        >
          <option value="All">全部人员</option>
          {participants.map(person => (
            <option key={person} value={person}>{person}</option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={event => setCategoryFilter(event.target.value)}
        >
          <option value="All">全部分类</option>
          {categories.map(category => (
            <option key={category} value={category}>
              {categoryLabels[category]}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="empty-state large-empty">
          <p>行程加载中...</p>
        </div>
      ) : filteredSchedules.length === 0 ? (
        <div className="empty-state large-empty">
          <p>没有找到行程记录</p>
          <span>
            {schedules.length === 0
              ? '行程记录会显示在这里。'
              : '请尝试更改筛选条件或搜索内容。'}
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
                    {categoryLabels[item.category] || item.category}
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
                  {item.category === 'Flight' ? '✈️' : item.title}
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
                    aria-label="编辑行程"
                    title="编辑"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    className="outline-button"
                    onClick={() => handleDelete(item)}
                    aria-label="删除行程"
                    title="删除"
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
              <h2>{editingId ? '编辑行程' : '添加行程'}</h2>

              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
                aria-label="关闭"
              >
                <X size={20} />
              </button>
            </div>

            <div className="schedule-form-fields">
              <label>
                开始日期 *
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
                结束日期（选填）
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
                活动分类 *
                <select
                  value={form.category}
                  onChange={event =>
                    updateForm('category', event.target.value)
                  }
                >
                  {categories.map(category => (
                    <option key={category} value={category}>
                      {categoryLabels[category]}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                参与人员 *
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
                    活动标题 *
                    <input
                      type="text"
                      value={form.title}
                      onChange={event =>
                        updateForm('title', event.target.value)
                      }
                      placeholder="请输入活动标题"
                      required
                    />
                  </label>

                  <label>
                    时间
                    <input
                      type="time"
                      value={form.event_time}
                      onChange={event =>
                        updateForm('event_time', event.target.value)
                      }
                    />
                  </label>

                  <label>
                    地点
                    <input
                      type="text"
                      value={form.location}
                      onChange={event =>
                        updateForm('location', event.target.value)
                      }
                      placeholder="请输入地点"
                    />
                  </label>
                </>
              )}

              <label>
                链接（选填）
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
                备注
                <textarea
                  value={form.notes}
                  onChange={event =>
                    updateForm('notes', event.target.value)
                  }
                  placeholder={
                    form.category === 'Flight'
                      ? '例如：飞往韩国'
                      : '补充说明'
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
                取消
              </button>

              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                {saving ? '保存中...' : '保存行程'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
