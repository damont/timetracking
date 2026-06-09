import { useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useRouter } from '../../hooks/useRouter'

interface VerifyEmailProps {
  token: string
}

type Status = 'verifying' | 'success' | 'error'

export default function VerifyEmail({ token }: VerifyEmailProps) {
  const { setTokenAndFetch } = useAuth()
  const { navigate } = useRouter()
  const [status, setStatus] = useState<Status>('verifying')
  const [error, setError] = useState('')
  const [resendEmail, setResendEmail] = useState('')
  const [resendMsg, setResendMsg] = useState('')
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return // guard against StrictMode double-invoke burning the token
    ran.current = true
    ;(async () => {
      try {
        const { access_token } = await api.verifyEmail(token)
        await setTokenAndFetch(access_token)
        setStatus('success')
        navigate('/week', true)
      } catch (err) {
        setStatus('error')
        setError(err instanceof ApiError ? err.message : 'Invalid or expired verification link.')
      }
    })()
  }, [token, setTokenAndFetch, navigate])

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault()
    setResendMsg('')
    try {
      await api.resendVerification(resendEmail)
      setResendMsg('If that email is registered and unverified, a new link is on its way.')
    } catch {
      setResendMsg('Could not resend. Please try again.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] px-4">
      <div className="w-full max-w-sm space-y-4 text-center">
        {status === 'verifying' && (
          <>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Verifying your email…</h1>
            <p className="text-sm text-[var(--text-secondary)]">One moment.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Email verified</h1>
            <p className="text-sm text-[var(--text-secondary)]">Signing you in…</p>
          </>
        )}
        {status === 'error' && (
          <>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Verification failed</h1>
            <p className="text-sm text-[var(--danger)]">{error}</p>
            <form onSubmit={handleResend} className="space-y-3 pt-2">
              <p className="text-sm text-[var(--text-secondary)]">
                Enter your email to get a fresh verification link:
              </p>
              <input
                type="email"
                placeholder="Email"
                value={resendEmail}
                onChange={e => setResendEmail(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
                required
              />
              <button
                type="submit"
                className="w-full py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded font-medium min-h-[44px] sm:min-h-0"
              >
                Resend verification email
              </button>
              {resendMsg && <p className="text-xs text-[var(--text-secondary)]">{resendMsg}</p>}
            </form>
            <p className="text-sm text-[var(--text-secondary)]">
              <a href="/login" onClick={e => { e.preventDefault(); navigate('/login') }} className="text-[var(--accent)]">
                Back to sign in
              </a>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
