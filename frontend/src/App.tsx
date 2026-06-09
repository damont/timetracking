import { useEffect } from 'react'
import { useAuth } from './context/AuthContext'
import { useRouter, matchPath } from './hooks/useRouter'
import { todayISO, weekStartFor } from './utils/dates'
import Login from './components/auth/Login'
import Register from './components/auth/Register'
import ForgotPassword from './components/auth/ForgotPassword'
import ResetPassword from './components/auth/ResetPassword'
import VerifyEmail from './components/auth/VerifyEmail'
import AppLayout from './components/layout/AppLayout'
import WeekView from './components/time/WeekView'
import UserProfile from './components/UserProfile'

type View = 'week' | 'profile'

function pathToView(path: string): View | null {
  const first = path.split('/').filter(Boolean)[0]
  if (first === 'week') return 'week'
  if (first === 'profile') return 'profile'
  return null
}

export default function App() {
  const { user, isLoading } = useAuth()
  const { path, navigate } = useRouter()

  const resetMatch = matchPath('/reset-password/:token', path)
  const resetToken = resetMatch?.token ?? null
  const verifyMatch = matchPath('/verify-email/:token', path)
  const verifyToken = verifyMatch?.token ?? null

  // Authenticated users on an unknown path → this week (but let the email-verify
  // landing run its own flow even if a stale session exists).
  useEffect(() => {
    if (!isLoading && user && !pathToView(path) && !verifyToken) {
      navigate(`/week/${weekStartFor(todayISO())}`, true)
    }
  }, [isLoading, user, path, verifyToken, navigate])

  // Unauthenticated users on a protected path → landing/login.
  useEffect(() => {
    if (!isLoading && !user && !resetToken && !verifyToken) {
      if (path !== '/' && path !== '/login' && path !== '/register' && path !== '/forgot-password') {
        navigate('/', true)
      }
    }
  }, [isLoading, user, path, resetToken, verifyToken, navigate])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)]">
        <p className="text-[var(--text-secondary)]">Loading...</p>
      </div>
    )
  }

  // Email-verification landing — runs regardless of auth state and self-navigates.
  if (verifyToken) return <VerifyEmail token={verifyToken} />

  // Unauthenticated views
  if (!user) {
    if (resetToken) return <ResetPassword token={resetToken} />
    if (path === '/forgot-password') return <ForgotPassword />
    if (path === '/register') return <Register />
    return <Login />
  }

  // Authenticated app
  const currentView = pathToView(path) ?? 'week'

  return (
    <AppLayout currentView={currentView}>
      {currentView === 'profile' ? <UserProfile /> : <WeekRoute path={path} />}
    </AppLayout>
  )
}

function WeekRoute({ path }: { path: string }) {
  const { navigate } = useRouter()

  // Resolve the week start from the URL (if any), normalizing any in-week date
  // to that week's Sunday so URLs stay canonical.
  const weekMatch = matchPath('/week/:date', path)
  const paramDate = weekMatch?.date
  const targetWeekStart = paramDate ? weekStartFor(paramDate) : weekStartFor(todayISO())

  useEffect(() => {
    if (paramDate !== targetWeekStart) {
      navigate(`/week/${targetWeekStart}`, true)
    }
  }, [paramDate, targetWeekStart, navigate])

  return <WeekView key={targetWeekStart} weekStart={targetWeekStart} />
}
