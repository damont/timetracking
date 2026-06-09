import { useState } from 'react'
import { useRouter } from '../../hooks/useRouter'
import { api } from '../../api/client'
import GoogleButton from './GoogleButton'

export default function Register() {
  const { navigate } = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  const [resendMsg, setResendMsg] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const res = await api.post<{ message: string; email: string }>('/api/auth/register', {
        name, email, password,
      })
      setPendingEmail(res.email)
    } catch {
      setError('Could not register. The email may already be in use.')
    }
  }

  const handleResend = async () => {
    if (!pendingEmail) return
    setResendMsg('')
    try {
      await api.resendVerification(pendingEmail)
      setResendMsg('Verification email sent again.')
    } catch {
      setResendMsg('Could not resend. Please try again.')
    }
  }

  if (pendingEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] px-4">
        <div className="w-full max-w-sm space-y-4 text-center">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Check your inbox</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            We sent a verification link to <strong className="text-[var(--text-primary)]">{pendingEmail}</strong>.
            Click it to activate your account and sign in.
          </p>
          <button onClick={handleResend} className="text-sm text-[var(--accent)] underline">
            Resend verification email
          </button>
          {resendMsg && <p className="text-xs text-[var(--text-secondary)]">{resendMsg}</p>}
          <p className="text-sm text-[var(--text-secondary)]">
            <a href="/login" onClick={e => { e.preventDefault(); navigate('/login') }} className="text-[var(--accent)]">
              Back to sign in
            </a>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] px-4">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] text-center">Create account</h1>

        <GoogleButton onSuccess={() => navigate('/week', true)} onError={setError} />

        {error && <p className="text-[var(--danger)] text-sm text-center">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            required
          />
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
            minLength={6}
            required
          />
          <button
            type="submit"
            className="w-full py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded font-medium min-h-[44px] sm:min-h-0"
          >
            Create account
          </button>
        </form>

        <p className="text-center text-sm text-[var(--text-secondary)]">
          Already have an account?{' '}
          <a href="/login" onClick={e => { e.preventDefault(); navigate('/login') }} className="text-[var(--accent)]">
            Sign in
          </a>
        </p>
      </div>
    </div>
  )
}
