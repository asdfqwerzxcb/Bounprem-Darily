
import React, { useEffect, useState } from 'react'
import LoginForm, { useAuth } from './Auth'
import WorkSchedules from './WorkSchedules'
import SocialPrivate from './SocialPrivate'
import Calendar from './Calendar'
import { supabase } from './supabase'
import {
  Home,
  CalendarDays,
  BriefcaseBusiness,
  Heart,
  Menu,
  X,
  Upload,
} from 'lucide-react'

const navItems = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'calendar', label: '日历', icon: CalendarDays },
  { id: 'work', label: '行程', icon: BriefcaseBusiness },
  { id: 'social', label: '动态', icon: Heart },
]

const PHOTO_BUCKET = 'homepage-photos'
const PHOTO_PATH = 'homepage-photo'

function getLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatUpcomingDate(value) {
  if (!value) return ''

  const [year, month, day] = value.split('-')
  return `${year}/${month}/${day}`
}

function App() {
  const {
    session,
    loading: authLoading,
    isAdmin,
    signOut,
  } = useAuth()

  const currentYear = new Date().getFullYear()

  const [loginOpen, setLoginOpen] = useState(false)
  const [page, setPage] = useState('home')
  const [menuOpen, setMenuOpen] = useState(false)

  const [upcomingWork, setUpcomingWork] = useState([])
  const [upcomingLoading, setUpcomingLoading] = useState(true)

  const [homepagePhoto, setHomepagePhoto] = useState('')
  const [photoUploading, setPhotoUploading] = useState(false)

  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [availableYears, setAvailableYears] = useState([currentYear])

  const [yearlyStats, setYearlyStats] = useState({
    joint: 0,
    boun: 0,
    prem: 0,
    socialBoun: 0,
    socialPrem: 0,
  })

  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) {
      setLoginOpen(true)
    }
  }, [])

  // Load upcoming work, available years and homepage photo
  useEffect(() => {
    async function loadHomepageData() {
      const today = new Date()
      const endDate = new Date(today)
      endDate.setDate(today.getDate() + 6)

      const start = getLocalDateString(today)
      const end = getLocalDateString(endDate)

      const [
        upcomingResult,
        schedulesYearsResult,
        socialYearsResult,
        photoResult,
      ] = await Promise.all([
        supabase
          .from('schedules')
          .select('*')
          .gte('event_date', start)
          .lte('event_date', end)
          .order('event_date', { ascending: true })
          .order('event_time', { ascending: true }),

        supabase
          .from('schedules')
          .select('event_date'),

        supabase
          .from('social_posts')
          .select('publish_date'),

        supabase.storage
          .from(PHOTO_BUCKET)
          .list('', { search: PHOTO_PATH, limit: 1 }),
      ])

      if (upcomingResult.error) {
        console.error('Failed to load upcoming work:', upcomingResult.error)
        setUpcomingWork([])
      } else {
        setUpcomingWork(upcomingResult.data || [])
      }

      setUpcomingLoading(false)

      if (schedulesYearsResult.error) {
        console.error('Failed to load schedule years:', schedulesYearsResult.error)
      }

      if (socialYearsResult.error) {
        console.error('Failed to load social post years:', socialYearsResult.error)
      }

      const years = new Set([currentYear])

      ;(schedulesYearsResult.data || []).forEach(item => {
        if (item.event_date) {
          years.add(Number(item.event_date.slice(0, 4)))
        }
      })

      ;(socialYearsResult.data || []).forEach(item => {
        if (item.publish_date) {
          years.add(Number(item.publish_date.slice(0, 4)))
        }
      })

      setAvailableYears(
        Array.from(years).sort((a, b) => b - a)
      )

      if (photoResult.error) {
        console.error('Failed to load homepage photo:', photoResult.error)
      } else {
        const photoExists = (photoResult.data || []).some(
          file => file.name === PHOTO_PATH
        )

        if (photoExists) {
          const { data } = supabase.storage
            .from(PHOTO_BUCKET)
            .getPublicUrl(PHOTO_PATH)

          setHomepagePhoto(`${data.publicUrl}?t=${Date.now()}`)
        }
      }
    }

    loadHomepageData()
  }, [])

  // Load statistics for the selected year
  useEffect(() => {
    let cancelled = false

    async function loadYearlyStats() {
      const yearStart = `${selectedYear}-01-01`
      const yearEnd = `${selectedYear}-12-31`

      const [schedulesResult, socialResult] = await Promise.all([
        supabase
          .from('schedules')
          .select('event_date, category, participants')
          .gte('event_date', yearStart)
          .lte('event_date', yearEnd),

        supabase
          .from('social_posts')
          .select('publish_date, idol')
          .gte('publish_date', yearStart)
          .lte('publish_date', yearEnd),
      ])

      if (schedulesResult.error) {
        console.error('Failed to load yearly schedules:', schedulesResult.error)
      }

      if (socialResult.error) {
        console.error('Failed to load yearly social posts:', socialResult.error)
      }

      if (cancelled) return

      const schedules = schedulesResult.data || []
      const socialPosts = socialResult.data || []

      setYearlyStats({
        joint: schedules.filter(item =>
          item.category !== 'Flight' &&
          item.participants === 'BounPrem'
        ).length,

        boun: schedules.filter(item =>
          item.category !== 'Flight' &&
          item.participants === 'Boun'
        ).length,

        prem: schedules.filter(item =>
          item.category !== 'Flight' &&
          item.participants === 'Prem'
        ).length,

        socialBoun: socialPosts.filter(item =>
          item.idol === 'Boun'
        ).length,

        socialPrem: socialPosts.filter(item =>
          item.idol === 'Prem'
        ).length,
      })
    }

    loadYearlyStats()

    return () => {
      cancelled = true
    }
  }, [selectedYear])

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件。')
      event.target.value = ''
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('图片大小不能超过 10 MB。')
      event.target.value = ''
      return
    }

    setPhotoUploading(true)

    const { error } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(PHOTO_PATH, file, {
        upsert: true,
        contentType: file.type,
        cacheControl: '0',
      })

    if (error) {
      console.error('Photo upload failed:', error)
      alert(`图片上传失败：${error.message}`)
    } else {
      const { data } = supabase.storage
        .from(PHOTO_BUCKET)
        .getPublicUrl(PHOTO_PATH)

      setHomepagePhoto(`${data.publicUrl}?t=${Date.now()}`)
      alert('首页图片已更新！')
    }

    setPhotoUploading(false)
    event.target.value = ''
  }

  const changePage = (id) => {
    setPage(id)
    setMenuOpen(false)
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">BP</div>

          <div>
            <div className="brand-name">BounPrem</div>
            <div className="brand-subtitle">
              DIARY · OUR LITTLE WORLD
            </div>
          </div>

          <button
            className="close-menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav>
          {navItems.map(item => {
            const Icon = item.icon

            return (
              <button
                key={item.id}
                className={`nav-item ${page === item.id ? 'active' : ''}`}
                onClick={() => changePage(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="side-decoration">♡</div>
          <p>Little Moments of Boun & Prem</p>
          <span>Every Moment, Treasured with Love</span>
        </div>
      </aside>

      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            {navItems.find(n => n.id === page)?.label}
          </div>

          <div className="topbar-right">
            <span className="status-dot desktop-only" />

            <span className="topbar-note desktop-only">
              个人档案
            </span>

            {session ? (
              <>
                <span className="topbar-note desktop-only">
                  {session.user.email}
                </span>

                {isAdmin && (
                  <span className="topbar-note desktop-only">
                    管理员
                  </span>
                )}

                <button
                  className="outline-button"
                  onClick={signOut}
                >
                  退出登录
                </button>
              </>
            ) : (
              <button
                className="outline-button"
                onClick={() => setLoginOpen(true)}
              >
                管理员登录
              </button>
            )}
          </div>
        </header>

        <div className="page-content">
          {loginOpen && (
            <LoginForm onClose={() => setLoginOpen(false)} />
          )}

          {page === 'home' && (
            <>
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">
                    Welcome to Our Little World
                  </div>

                  <h1>BounPrem <em>Diary</em></h1>

                  <p className="welcome-text">
                    Collecting Every Moment and Memory with Love.
                  </p>
                </div>

                <div className="welcome-heart">♡</div>
              </section>

              <section className="couple-photo">
                {homepagePhoto ? (
                  <img
                    className="homepage-photo-image"
                    src={homepagePhoto}
                    alt="BounPrem 美好瞬间"
                  />
                ) : (
                  <div className="photo-placeholder">
                    <div className="photo-heart">♡</div>
                    <h2>珍藏的美好瞬间</h2>
                    <p>在这里上传你喜欢的 BounPrem 照片</p>
                    <span>首页照片</span>
                  </div>
                )}

                {isAdmin && (
                  <label className="homepage-photo-upload">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      disabled={photoUploading}
                    />
                    {photoUploading ? (
                      <>上传中...</>
                    ) : (
                      <>
                        <Upload size={15} />
                        {homepagePhoto ? '更换照片' : '上传照片'}
                      </>
                    )}
                  </label>
                )}
              </section>

              <section className="section-block">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">即将到来</div>
                    <h2>即将到来的行程</h2>
                  </div>

                  <button
                    className="text-link"
                    onClick={() => changePage('work')}
                  >
                    查看全部 <span>→</span>
                  </button>
                </div>

                {upcomingLoading ? (
                  <div className="empty-state">
                    <p>加载中...</p>
                  </div>
                ) : upcomingWork.length === 0 ? (
                  <div className="empty-state">
                    <CalendarDays size={23} />
                    <p>暂无近期行程</p>
                    <span>
                      即将到来的行程会显示在这里。
                    </span>
                  </div>
                ) : (
                  <div className="upcoming-list">
                    {upcomingWork.map(item => (
                      <div className="upcoming-item" key={item.id}>
                        <div className="upcoming-date">
                          {formatUpcomingDate(item.event_date)}
                        </div>

                        <div className="upcoming-info">
                          <h3>
                            {item.category === 'Flight'
                              ? '✈️'
                              : item.title}
                          </h3>

                          <div className="upcoming-meta">
                            <span>{item.participants}</span>

                            {item.event_time && (
                              <span>{item.event_time.slice(0, 5)}</span>
                            )}

                            {item.location && (
                              <span>{item.location}</span>
                            )}
                          </div>
                        </div>

                        <span className={`upcoming-category ${
                          item.category === 'Flight' ? 'flight' : 'work'
                        }`}>
                          {item.category === 'Flight' ? '✈️' : item.category === 'Business' ? '商务' : item.category === 'Fan Meeting' ? 'FM' : item.category === 'Media' ? '公开活动' : item.category === 'Filming' ? '拍摄' : '其他'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="section-block">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">年度概览</div>
                    <h2>年度统计</h2>
                  </div>

                  <select
                    className="year-select"
                    value={selectedYear}
                    onChange={(event) => setSelectedYear(Number(event.target.value))}
                    style={{
                      padding: '9px 30px 9px 12px',
                      border: '1px solid #e5e0dc',
                      borderRadius: '8px',
                      background: '#fff',
                      color: '#555',
                      fontSize: '13px',
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      outline: 'none',
                    }}
                  >
                    {availableYears.map(year => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="stats-grid">
                  <div className="stat-card joint">
                    <span className="stat-label">BOUNPREM 合体活动</span>
                    <strong>{yearlyStats.joint}</strong>
                    <span className="stat-caption">
                      双人行程
                    </span>
                  </div>

                  <div className="stat-card boun">
                    <span className="stat-label">BOUN SOLO</span>
                    <strong>{yearlyStats.boun}</strong>
                    <span className="stat-caption">
                      Boun 个人行程
                    </span>
                  </div>

                  <div className="stat-card prem">
                    <span className="stat-label">PREM SOLO</span>
                    <strong>{yearlyStats.prem}</strong>
                    <span className="stat-caption">
                      Prem 个人行程
                    </span>
                  </div>

                  <div className="stat-card social-boun">
                    <span className="stat-label">BOUN 社媒动态</span>
                    <strong>{yearlyStats.socialBoun}</strong>
                    <span className="stat-caption">
                      社交媒体发布
                    </span>
                  </div>

                  <div className="stat-card social-prem">
                    <span className="stat-label">PREM 社媒动态</span>
                    <strong>{yearlyStats.socialPrem}</strong>
                    <span className="stat-caption">
                      社交媒体发布
                    </span>
                  </div>
                </div>
              </section>
            </>
          )}

          {page === 'calendar' && <Calendar />}

          {page === 'work' && (
            <WorkSchedules isAdmin={isAdmin} />
          )}

          {page === 'social' && (
            <SocialPrivate isAdmin={isAdmin} />
          )}

          <footer className="footer">
            <span>BOUNPREM DIARY</span>
            <span>Every Memory, Treasured with Love ♡</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
