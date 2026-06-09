import { useAuth } from '../../context/AuthContext'
import { useRouter } from '../../hooks/useRouter'

interface AppLayoutProps {
  currentView: string
  children: React.ReactNode
}

const NAV_ITEMS = [
  { key: 'week', label: 'Week' },
]

export default function AppLayout({ currentView, children }: AppLayoutProps) {
  const { user, logout } = useAuth()
  const { navigate } = useRouter()

  return (
    <div className="min-h-screen bg-[var(--bg-main)]">
      <header className="bg-[var(--header-bg)] border-b border-[var(--border-color)] px-4 py-3">
        <div className="flex items-center justify-between">
          <a
            href="/week"
            onClick={e => { e.preventDefault(); navigate('/week') }}
            className="text-lg font-semibold text-[var(--text-primary)]"
          >
            Time Tracker
          </a>
          <div className="flex items-center gap-4">
            <a
              href="/profile"
              onClick={e => { e.preventDefault(); navigate('/profile') }}
              className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {user?.name}
            </a>
            <button
              onClick={logout}
              className="text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Logout
            </button>
          </div>
        </div>
        <nav className="flex gap-1 mt-2 overflow-x-auto">
          {NAV_ITEMS.map(item => (
            <a
              key={item.key}
              href={`/${item.key}`}
              onClick={e => { e.preventDefault(); navigate(`/${item.key}`) }}
              className={`px-3 py-1.5 rounded text-sm min-h-[44px] sm:min-h-0 flex items-center ${
                currentView === item.key
                  ? 'bg-[var(--selected-bg)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="p-4">{children}</main>
    </div>
  )
}
