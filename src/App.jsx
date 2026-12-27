
import React, { useEffect, useState } from 'react'
import LoginForm, { useAuth } from './Auth'
import WorkSchedules from './WorkSchedules'
import SocialPrivate from './SocialPrivate'
import Calendar from './Calendar'
import {
  Home,
  CalendarDays,
  BriefcaseBusiness,
  Heart,
  Menu,
  X,
} from 'lucide-react'

const navItems = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'work', label: 'Work Schedules', icon: BriefcaseBusiness },
  { id: 'social', label: 'Social & Private', icon: Heart },
]

function App() {
  const {
    session,
    loading: authLoading,
    isAdmin,
    signOut,
  } = useAuth()

  const [loginOpen, setLoginOpen] = useState(false)
  const [page, setPage] = useState('home')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) {
      setLoginOpen(true)
    }
  }, [])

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
            BounPrem Diary <span>/</span>{' '}
            {navItems.find(n => n.id === page)?.label}
          </div>

          <div className="topbar-right">
            <span className="status-dot" />
            <span className="topbar-note">PERSONAL ARCHIVE</span>

            {session ? (
              <>
                <span className="topbar-note">
                  {session.user.email}
                </span>

                {isAdmin && (
                  <span className="topbar-note">ADMIN</span>
                )}

                <button
                  className="outline-button"
                  onClick={signOut}
                >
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
                  <div className="eyebrow">
                    WELCOME TO OUR LITTLE WORLD
                  </div>

                  <h1>BounPrem <em>Diary</em></h1>

                  <p className="welcome-text">
                    Every moment, every memory, collected with love.
                  </p>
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

                  <button
                    className="text-link"
                    onClick={() => changePage('work')}
                  >
                    View all <span>→</span>
                  </button>
                </div>

                <div className="empty-state">
                  <CalendarDays size={23} />
                  <p>No Upcoming Events</p>
                  <span>
                    Your upcoming schedules will appear here.
                  </span>
                </div>
              </section>

              <section className="section-block">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">THIS YEAR</div>
                    <h2>Yearly Statistics</h2>
                  </div>

                  <span className="year-label">
                    {new Date().getFullYear()}
                  </span>
                </div>

                <div className="stats-grid">
                  <div className="stat-card joint">
                    <span className="stat-label">BOUNPREM JOINT</span>
                    <strong>0</strong>
                    <span className="stat-caption">
                      Joint schedules
                    </span>
                  </div>

                  <div className="stat-card boun">
                    <span className="stat-label">BOUN SOLO</span>
                    <strong>0</strong>
                    <span className="stat-caption">
                      Individual schedules
                    </span>
                  </div>

                  <div className="stat-card prem">
                    <span className="stat-label">PREM SOLO</span>
                    <strong>0</strong>
                    <span className="stat-caption">
                      Individual schedules
                    </span>
                  </div>

                  <div className="stat-card social-boun">
                    <span className="stat-label">BOUN SOCIAL</span>
                    <strong>0</strong>
                    <span className="stat-caption">
                      Social media posts
                    </span>
                  </div>

                  <div className="stat-card social-prem">
                    <span className="stat-label">PREM SOCIAL</span>
                    <strong>0</strong>
                    <span className="stat-caption">
                      Social media posts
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
            <span>COLLECTING MEMORIES WITH LOVE ♡</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
