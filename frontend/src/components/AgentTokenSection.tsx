import { useState } from 'react'
import { api } from '../api/client'
import { agentSkill, downloadSkill } from '../lib/agentSkill'

const DURATIONS = [
  { days: 1, label: '1 day' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '365 days' },
]

export default function AgentTokenSection() {
  const origin = window.location.origin
  const [expiresInDays, setExpiresInDays] = useState(365)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const handleGenerate = async () => {
    setLoading(true)
    setError('')
    setCopied(false)
    try {
      const res = await api.agentToken(expiresInDays)
      setToken(res.access_token)
    } catch {
      setError('Could not generate a token. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    if (!token) return
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
    } catch {
      setError('Could not copy. Select the text and copy manually.')
    }
  }

  const handleDismiss = () => {
    setToken(null) // token is shown once, then discarded from state
    setCopied(false)
  }

  const handleDownloadSkill = () => {
    const md = agentSkill({
      appName: 'timetracking',
      baseUrl: origin,
      description:
        'A personal time tracker. The operator logs blocks of time they spent on activities, ' +
        'reviews them by week, and browses history. Everything is private to the operator.',
      dataModel:
        'The data model is time entries. Each entry belongs to the authenticated user and has a ' +
        'date (YYYY-MM-DD), a start time and duration in 30-minute increments, a title, and an ' +
        'optional description. Weeks run Sunday through Saturday. Entries may overlap.',
      capabilities: [
        'Log a block of time on a given day with a title and optional note',
        'Summarize how time was spent over a week or date range',
        'Find or delete entries matching a title or day',
      ],
    })
    downloadSkill('timetracking', md)
  }

  const linkClass = 'text-[var(--accent)] break-all hover:underline'

  return (
    <section className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-lg p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Agent tokens</h2>
        <button
          onClick={handleDownloadSkill}
          className="text-sm px-3 py-2 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded min-h-[44px] sm:min-h-0"
        >
          Download skill
        </button>
      </div>

      <p className="text-sm text-[var(--text-secondary)]">
        Mint a long-lived token so an AI agent or script can use this API as you. The agent
        authenticates with the token and discovers endpoints from the OpenAPI schema below.
      </p>

      <div className="text-xs space-y-1">
        <div>
          <span className="text-[var(--text-muted)]">API base: </span>
          <span className="text-[var(--text-primary)] break-all">{origin}/api</span>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">OpenAPI schema: </span>
          <a href={`${origin}/api/openapi.json`} target="_blank" rel="noreferrer" className={linkClass}>
            {origin}/api/openapi.json
          </a>
        </div>
        <div>
          <span className="text-[var(--text-muted)]">Swagger UI: </span>
          <a href={`${origin}/api/agent`} target="_blank" rel="noreferrer" className={linkClass}>
            {origin}/api/agent
          </a>
        </div>
      </div>

      {error && <p className="text-[var(--danger)] text-sm">{error}</p>}

      {token ? (
        <div className="space-y-2">
          <p className="text-xs text-[var(--warning)]">
            Copy this now — it won't be shown again.
          </p>
          <textarea
            readOnly
            value={token}
            rows={4}
            onFocus={e => e.currentTarget.select()}
            className="w-full px-3 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] rounded text-[var(--text-primary)] text-xs font-mono resize-none break-all"
          />
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className="flex-1 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded font-medium min-h-[44px] sm:min-h-0"
            >
              {copied ? 'Copied!' : 'Copy to clipboard'}
            </button>
            <button
              onClick={handleDismiss}
              className="flex-1 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded font-medium min-h-[44px] sm:min-h-0"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1 space-y-1">
            <label className="text-xs text-[var(--text-muted)]">Expires in</label>
            <select
              value={expiresInDays}
              onChange={e => setExpiresInDays(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            >
              {DURATIONS.map(d => (
                <option key={d.days} value={d.days}>{d.label}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="py-2 px-4 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded font-medium min-h-[44px] sm:min-h-0 disabled:opacity-50"
          >
            {loading ? 'Generating…' : 'Generate'}
          </button>
        </div>
      )}
    </section>
  )
}
