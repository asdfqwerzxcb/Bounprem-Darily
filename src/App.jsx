
import React, { useEffect, useState } from 'react'
import LoginForm, { useAuth } from './Auth'
import {
  Home, CalendarDays, BriefcaseBusiness, Heart,
  Users, Plane, Plus, Search, Settings,
  ChevronLeft, ChevronRight, ExternalLink,
  Instagram, Menu, X
} from 'lucide-react'

const navItems = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'work', label: 'Work Schedules', icon: BriefcaseBusiness },
  { id: 'social', label: 'Social & Private', icon: Heart },
  { id: 'idols', label: 'My Idols', icon: Users },
]

const sampleEvents = [
  { day: 3, title: 'Fan Meeting', person: 'BounPrem', type: 'work' },
  { day: 8, title: 'Instagram', person: 'Boun', type: 'social' },
  { day: 12, title: 'Filming', person: 'Prem', type: 'work' },
  { day: 18, title: 'Business', person: 'BounPrem', type: 'work' },
  { day: 22, title: 'Flight', person: 'BounPrem', type: 'flight' },
  { day: 26, title: 'Private', person: 'Duo', type: 'private' },
]

function App() {
    const { session, loading: authLoading, isAdmin, signOut } = useAuth()
  const [loginOpen, setLoginOpen] = useState(false)
  useEffect(() => {
  if (window.location.hash.includes('type=recovery')) {
    setLoginOpen(true)
  }
}, [])
  const [page, setPage] = useState('home')
  const [month, setMonth] = useState(new Date())
  const [menuOpen, setMenuOpen] = useState(false)

  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const monthName = month.toLocaleString('en-US', { month: 'long' })
  const firstDay = new Date(year, monthIndex, 1).getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()

  const goMonth = (step) => {
    setMonth(new Date(year, monthIndex + step, 1))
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
            <div className="brand-subtitle">DIARY · OUR LITTLE WORLD</div>
          </div>
          <button className="close-menu" onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="nav-caption">MENU</div>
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
          <p>A little diary of<br />Boun & Prem</p>
          <span>MADE WITH LOVE</span>
        </div>
      </aside>

      {menuOpen && <div className="mobile-overlay" onClick={() => setMenuOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="breadcrumb">BounPrem Diary <span>/</span> {navItems.find(n => n.id === page)?.label}</div>
                    <div className="topbar-right">
            <span className="status-dot" />
            <span className="topbar-note">PERSONAL ARCHIVE</span>

            {session ? (
              <>
                <span className="topbar-note">{session.user.email}</span>
                {isAdmin && <span className="topbar-note">ADMIN</span>}
                <button className="outline-button" onClick={signOut}>
                  Sign Out
                </button>
              </>
            ) : (
              <button
                className="outline-button"
                onClick={() => setLoginOpen(true)}
              >
                Admin Login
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
                  <div className="eyebrow">WELCOME TO OUR LITTLE WORLD</div>
                  <h1>BounPrem <em>Diary</em></h1>
                  <p className="welcome-text">Every moment, every memory, collected with love.</p>
                </div>
                <div className="welcome-heart">♡</div>
              </section>

              <section className="couple-photo">
                <div className="photo-placeholder">
                  <div className="photo-heart">♡</div>
                  <h2>Our Favorite Moments</h2>
                  <p>Upload your favorite BounPrem photo here</p>
                  <span>HOMEPAGE PHOTO</span>
                </div>
              </section>

              <section className="section-block">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">COMING UP</div>
                    <h2>Upcoming Work</h2>
                  </div>
                  <button className="text-link" onClick={() => changePage('work')}>View all <span>→</span></button>
                </div>
                <div className="empty-state">
                  <CalendarDays size={23} />
                  <p>No Upcoming Events</p>
                  <span>Your upcoming schedules will appear here.</span>
                </div>
              </section>

              <section className="section-block">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">THIS YEAR</div>
                    <h2>Yearly Statistics</h2>
                  </div>
                  <span className="year-label">{new Date().getFullYear()}</span>
                </div>
                <div className="stats-grid">
                  <div className="stat-card joint">
                    <span className="stat-label">BOUNPREM JOINT</span>
                    <strong>0</strong>
                    <span className="stat-caption">Joint schedules</span>
                  </div>
                  <div className="stat-card boun">
                    <span className="stat-label">BOUN SOLO</span>
                    <strong>0</strong>
                    <span className="stat-caption">Individual schedules</span>
                  </div>
                  <div className="stat-card prem">
                    <span className="stat-label">PREM SOLO</span>
                    <strong>0</strong>
                    <span className="stat-caption">Individual schedules</span>
                  </div>
                  <div className="stat-card social-boun">
                    <span className="stat-label">BOUN SOCIAL</span>
                    <strong>0</strong>
                    <span className="stat-caption">Social media posts</span>
                  </div>
                  <div className="stat-card social-prem">
                    <span className="stat-label">PREM SOCIAL</span>
                    <strong>0</strong>
                    <span className="stat-caption">Social media posts</span>
                  </div>
                </div>
              </section>

              <section className="section-block calendar-section">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">ALL THE LITTLE MOMENTS</div>
                    <h2>Calendar</h2>
                  </div>
                  <button className="filter-button"><Settings size={15} /> Filter</button>
                </div>
                <div className="calendar-card">
                  <div className="calendar-toolbar">
                    <button onClick={() => goMonth(-1)}><ChevronLeft size={19} /></button>
                    <h3>{monthName} {year}</h3>
                    <button onClick={() => goMonth(1)}><ChevronRight size={19} /></button>
                  </div>
                  <div className="calendar-grid">
                    {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(day => (
                      <div className="weekday" key={day}>{day}</div>
                    ))}
                    {Array.from({ length: firstDay }).map((_, i) => (
                      <div className="calendar-day blank" key={`blank-${i}`} />
                    ))}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const day = i + 1
                      const events = sampleEvents.filter(e => e.day === day)
                      return (
                        <div className="calendar-day" key={day}>
                          <span>{day}</span>
                          <div className="day-dots">
                            {events.map((event, index) => (
                              <i key={index} className={`dot ${event.person.toLowerCase()} ${event.type}`} />
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div className="calendar-legend">
                    <span><i className="dot boun" /> Boun</span>
                    <span><i className="dot prem" /> Prem</span>
                    <span><i className="dot duo" /> Duo</span>
                    <span><Plane size={13} /> Flight</span>
                  </div>
                </div>
              </section>
            </>
          )}

          {page === 'work' && (
            <>
              <div className="page-title-row">
                <div>
                  <div className="eyebrow">THEIR PROFESSIONAL JOURNEY</div>
                  <h1>Work <em>Schedules</em></h1>
                  <p className="welcome-text">Every appearance, project and special event.</p>
                </div>
                <button className="primary-button"><Plus size={17} /> Add Schedule</button>
              </div>
              <div className="filter-panel">
                <Search size={17} />
                <span>Search schedules...</span>
                <button>Year</button>
                <button>Month</button>
                <button>Participant</button>
                <button>Category</button>
              </div>
              <div className="empty-state large-empty">
                <BriefcaseBusiness size={28} />
                <h3>No schedules yet</h3>
                <p>Your work schedules will appear here.</p>
              </div>
            </>
          )}

          {page === 'social' && (
            <>
              <div className="page-title-row">
                <div>
                  <div className="eyebrow">BEHIND THE MOMENTS</div>
                  <h1>Social <em>& Private</em></h1>
                  <p className="welcome-text">Social updates and memorable moments in one timeline.</p>
                </div>
                <button className="primary-button"><Plus size={17} /> Add Record</button>
              </div>
              <div className="filter-panel">
                <Search size={17} />
                <span>Search records...</span>
                <button>Year</button>
                <button>Month</button>
                <button>Person</button>
                <button>Type</button>
              </div>
              <div className="empty-state large-empty">
                <Heart size={28} />
                <h3>No records yet</h3>
                <p>Social media posts and private sightings will appear here.</p>
              </div>
            </>
          )}

          {page === 'idols' && (
            <>
              <div className="page-title-row">
                <div>
                  <div className="eyebrow">GET TO KNOW THEM</div>
                  <h1>My <em>Idols</em></h1>
                  <p className="welcome-text">Two people, countless reasons to smile.</p>
                </div>
              </div>
              <div className="idol-grid">
                <div className="idol-card boun-card">
                  <div className="idol-photo-placeholder">B</div>
                  <div className="idol-card-content">
                    <span className="idol-tag">THE RED SIDE</span>
                    <h2>Boun</h2>
                    <p>Personal profile and memories.</p>
                    <button className="outline-button">Edit Profile <ExternalLink size={14} /></button>
                  </div>
                </div>
                <div className="idol-card prem-card">
                  <div className="idol-photo-placeholder">P</div>
                  <div className="idol-card-content">
                    <span className="idol-tag">THE BLUE SIDE</span>
                    <h2>Prem</h2>
                    <p>Personal profile and memories.</p>
                    <button className="outline-button">Edit Profile <ExternalLink size={14} /></button>
                  </div>
                </div>
              </div>
            </>
          )}

          <footer className="footer">
            <span>BOUNPREM DIARY</span>
            <span>COLLECTING MEMORIES WITH LOVE ♡</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
