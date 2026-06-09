import { GoogleLogin } from '@react-oauth/google'
import { useAuth } from '../../context/AuthContext'

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

interface GoogleButtonProps {
  onSuccess: () => void
  onError: (message: string) => void
}

/**
 * Renders the Google Sign-In button when VITE_GOOGLE_CLIENT_ID is configured,
 * plus an "or" divider. Renders nothing when there's no Client ID, so the app
 * still works with plain email/password during setup or in CI builds.
 */
export default function GoogleButton({ onSuccess, onError }: GoogleButtonProps) {
  const { googleLogin } = useAuth()

  if (!googleClientId) return null

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <GoogleLogin
          theme="filled_black"
          shape="pill"
          onSuccess={async (resp) => {
            if (!resp.credential) {
              onError('Google login failed')
              return
            }
            try {
              await googleLogin(resp.credential)
              onSuccess()
            } catch {
              onError('Google login failed')
            }
          }}
          onError={() => onError('Google login failed')}
        />
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-[var(--border-color)]" />
        <span className="text-xs text-[var(--text-muted)]">or</span>
        <div className="flex-1 h-px bg-[var(--border-color)]" />
      </div>
    </div>
  )
}
