import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export function useAuth() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('读取登录状态失败：', error.message)
      }

      setSession(data?.session ?? null)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])
    useEffect(() => {
    if (!session) {
      setIsAdmin(false)
      return
    }

    checkAdmin()
  }, [session])
  async function checkAdmin() {
    const { data, error } = await supabase.rpc('is_admin')

    if (error) {
      console.error('管理员身份验证失败：', error.message)
      setIsAdmin(false)
      return
    }

    setIsAdmin(data === true)
  }
  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) throw error
    return data
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  return { session, loading, isAdmin, signIn, signOut }
}

export default function LoginForm({ onClose }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')

    const { error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      })

    setBusy(false)

    if (loginError) {
      setError('登录失败，请检查邮箱和密码。')
      return
    }

    if (onClose) onClose()
  }

  return (
    <div className="login-overlay">
      <form className="login-card" onSubmit={handleSubmit}>
        <h2>Admin Login</h2>
        <p>Sign in to manage BounPrem Diary.</p>

        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter your email"
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          required
        />

        {error && <p className="login-error">{error}</p>}

        <button type="submit" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign In'}
        </button>

        {onClose && (
          <button
            type="button"
            className="login-cancel"
            onClick={onClose}
          >
            Cancel
          </button>
        )}
      </form>
    </div>
  )
}
