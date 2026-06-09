import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useRouter } from '../../hooks/useRouter'
import { api, ApiError } from '../../api/client'
import GoogleButton from './GoogleButton'

export default function Login() {
  const { login } = useAuth()
  const { navigate } = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [unverified, setUnverified] = useState(false)
  const [resendMsg, setResendMsg] = useState('')

  const goToApp = () => navigate('/week', true)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setResendMsg('')
    setUnverified(false)
    try {
      await login(email, password)
      goToApp()
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && err.message === 'email_not_verified') {
        setUnverified(true)
        setError("Your email isn't verified yet. Check your inbox for the verification link.")
      } else {
        setError('Invalid credentials')
      }
    }
  }

  const handleResend = async () => {
    setResendMsg('')
    try {
      await api.resendVerification(email)
      setResendMsg('Verification email sent. Check your inbox.')
    } catch {
      setResendMsg('Could not resend. Please try again.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] px-4">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] text-center">Time Tracker</h1>
        <p className="text-center text-sm text-[var(--text-secondary)]">Sign in to continue</p>

        <GoogleButton onSuccess={goToApp} onError={setError} />

        {error && <p className="text-[var(--danger)] text-sm text-center">{error}</p>}
        {unverified && (
          <div className="text-center">
            <button onClick={handleResend} className="text-sm text-[var(--accent)] underline">
              Resend verification email
            </button>
            {resendMsg && <p className="text-xs text-[var(--text-secondary)] mt-1">{resendMsg}</p>}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            required
          />
          <button
            type="submit"
            className="w-full py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded font-medium min-h-[44px] sm:min-h-0"
          >
            Sign in
          </button>
        </form>

        <p className="text-center text-sm text-[var(--text-secondary)]">
          <a href="/forgot-password" onClick={e => { e.preventDefault(); navigate('/forgot-password') }} className="text-[var(--accent)]">
            Forgot password?
          </a>
        </p>
        <p className="text-center text-sm text-[var(--text-secondary)]">
          Don't have an account?{' '}
          <a href="/register" onClick={e => { e.preventDefault(); navigate('/register') }} className="text-[var(--accent)]">
            Register
          </a>
        </p>
      </div>
    </div>
  )
}
