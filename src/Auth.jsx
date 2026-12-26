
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
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [mode, setMode] = useState(() =>
    window.location.hash.includes('type=recovery')
      ? 'recovery'
      : 'login'
  )

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('recovery')
        setError('')
        setMessage('')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function handleLogin(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')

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

  async function handleForgotPassword(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')

    const { error: resetError } =
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })

    setBusy(false)

    if (resetError) {
      setError('邮件发送失败：' + resetError.message)
      return
    }

    setMessage('Password reset email sent. Please check your inbox.')
  }

  async function handleUpdatePassword(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')

    if (newPassword.length < 6) {
      setBusy(false)
      setError('密码至少需要 6 个字符。')
      return
    }

    if (newPassword !== confirmPassword) {
      setBusy(false)
      setError('两次输入的密码不一致。')
      return
    }

    const { error: updateError } =
      await supabase.auth.updateUser({
        password: newPassword,
      })

    setBusy(false)

    if (updateError) {
      setError('密码修改失败：' + updateError.message)
      return
    }

    setPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setMessage('Password updated successfully. You can now sign in.')
    setMode('login')
    window.history.replaceState(null, '', window.location.pathname)
  }

  return (
    <div className="login-overlay">
      <form
        className="login-card"
        onSubmit={
          mode === 'login'
            ? handleLogin
            : mode === 'forgot'
              ? handleForgotPassword
              : handleUpdatePassword
        }
      >
        {mode === 'login' && (
          <>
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

            <button
              type="button"
              className="login-cancel"
              onClick={() => {
                setMode('forgot')
                setError('')
                setMessage('')
              }}
            >
              Forgot Password?
            </button>

            <button type="submit" disabled={busy}>
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </>
        )}

        {mode === 'forgot' && (
          <>
            <h2>Reset Password</h2>
            <p>Enter your admin email to receive a reset link.</p>

            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />

            <button type="submit" disabled={busy}>
              {busy ? 'Sending...' : 'Send Reset Email'}
            </button>

            <button
              type="button"
              className="login-cancel"
              onClick={() => {
                setMode('login')
                setError('')
                setMessage('')
              }}
            >
              Back to Login
            </button>
          </>
        )}

        {mode === 'recovery' && (
          <>
            <h2>Set New Password</h2>
            <p>Enter your new password below.</p>

            <label>New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="At least 6 characters"
              required
            />

            <label>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Enter password again"
              required
            />

            <button type="submit" disabled={busy}>
              {busy ? 'Updating...' : 'Update Password'}
            </button>
          </>
        )}

        {error && <p className="login-error">{error}</p>}
        {message && <p>{message}</p>}

        {onClose && mode === 'login' && (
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
