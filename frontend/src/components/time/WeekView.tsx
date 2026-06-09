import { useEffect, useState, useCallback } from 'react'
import { api } from '../../api/client'
import { useRouter } from '../../hooks/useRouter'
import type { TimeEntry } from '../../types'
import {
  weekDays, addDays, weekRangeLabel, weekdayName, shortDate,
  formatTime, formatDuration, todayISO, weekStartFor,
} from '../../utils/dates'
import EntryForm from './EntryForm'

interface WeekViewProps {
  weekStart: string // Sunday, YYYY-MM-DD
}

export default function WeekView({ weekStart }: WeekViewProps) {
  const { navigate } = useRouter()
  const [entries, setEntries] = useState<TimeEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Form state: 'closed', or open for a specific day / existing entry.
  const [formOpen, setFormOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null)
  const [formDate, setFormDate] = useState(weekStart)

  const days = weekDays(weekStart)
  const rangeStart = days[0]
  const rangeEnd = days[6]
  const today = todayISO()
  const currentWeekStart = weekStartFor(today)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.get<TimeEntry[]>(
        `/api/time-entries/?start=${rangeStart}&end=${rangeEnd}`,
      )
      setEntries(data)
    } catch {
      setError('Could not load entries.')
    } finally {
      setLoading(false)
    }
  }, [rangeStart, rangeEnd])

  useEffect(() => { load() }, [load])

  const openNew = (date: string) => {
    setEditingEntry(null)
    setFormDate(date)
    setFormOpen(true)
  }

  const openEdit = (entry: TimeEntry) => {
    setEditingEntry(entry)
    setFormDate(entry.date)
    setFormOpen(true)
  }

  const handleSaved = () => {
    setFormOpen(false)
    setEditingEntry(null)
    load()
  }

  const handleDelete = async (entry: TimeEntry) => {
    if (!confirm(`Delete "${entry.title}"?`)) return
    try {
      await api.delete(`/api/time-entries/${entry.id}`)
      load()
    } catch {
      setError('Could not delete the entry.')
    }
  }

  const entriesForDay = (date: string) =>
    entries.filter(e => e.date === date).sort((a, b) => a.start_minutes - b.start_minutes)

  const weekTotal = entries.reduce((sum, e) => sum + e.duration_minutes, 0)

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Week navigation */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => navigate(`/week/${addDays(weekStart, -7)}`)}
          aria-label="Previous week"
          className="px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
        >
          ‹
        </button>
        <div className="text-center">
          <div className="text-base font-semibold text-[var(--text-primary)]">{weekRangeLabel(weekStart)}</div>
          <div className="text-xs text-[var(--text-muted)]">
            {weekTotal > 0 ? `${formatDuration(weekTotal)} tracked` : 'No time tracked'}
          </div>
        </div>
        <button
          onClick={() => navigate(`/week/${addDays(weekStart, 7)}`)}
          aria-label="Next week"
          className="px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
        >
          ›
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        {weekStart !== currentWeekStart ? (
          <button
            onClick={() => navigate(`/week/${currentWeekStart}`)}
            className="text-sm text-[var(--accent)] min-h-[44px] sm:min-h-0"
          >
            Jump to this week
          </button>
        ) : <span />}
        <button
          onClick={() => openNew(days.includes(today) ? today : rangeStart)}
          className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded font-medium min-h-[44px] sm:min-h-0"
        >
          + Add time
        </button>
      </div>

      {error && <p className="text-[var(--danger)] text-sm">{error}</p>}
      {loading ? (
        <p className="text-[var(--text-secondary)] text-center py-8">Loading…</p>
      ) : (
        <div className="space-y-3">
          {days.map(date => {
            const dayEntries = entriesForDay(date)
            const isToday = date === today
            return (
              <section
                key={date}
                className={`bg-[var(--bg-surface)] border rounded-lg overflow-hidden ${
                  isToday ? 'border-[var(--accent)]' : 'border-[var(--border-color)]'
                }`}
              >
                <div className="flex items-center justify-between px-4 py-2 bg-[var(--header-bg)]">
                  <div className="flex items-baseline gap-2">
                    <span className={`text-sm font-medium ${isToday ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                      {weekdayName(date)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">{shortDate(date)}</span>
                  </div>
                  <button
                    onClick={() => openNew(date)}
                    aria-label={`Add entry on ${weekdayName(date)}`}
                    className="text-[var(--text-secondary)] hover:text-[var(--accent)] text-lg leading-none px-2 min-h-[44px] sm:min-h-0"
                  >
                    +
                  </button>
                </div>

                {dayEntries.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-[var(--text-muted)]">No entries</p>
                ) : (
                  <ul className="divide-y divide-[var(--border-color)]">
                    {dayEntries.map(entry => (
                      <li key={entry.id} className="px-4 py-3 flex items-start justify-between gap-3">
                        <button
                          onClick={() => openEdit(entry)}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                              {formatTime(entry.start_minutes)}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-raised)] text-[var(--text-muted)]">
                              {formatDuration(entry.duration_minutes)}
                            </span>
                          </div>
                          <p className="text-sm text-[var(--text-primary)] font-medium truncate">{entry.title}</p>
                          {entry.description && (
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">{entry.description}</p>
                          )}
                        </button>
                        <button
                          onClick={() => handleDelete(entry)}
                          aria-label="Delete entry"
                          className="text-[var(--text-muted)] hover:text-[var(--danger)] text-sm shrink-0 min-h-[44px] sm:min-h-0 px-1"
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}

      {formOpen && (
        <EntryForm
          entry={editingEntry}
          defaultDate={formDate}
          onClose={() => { setFormOpen(false); setEditingEntry(null) }}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
