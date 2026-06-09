import { useState } from 'react'
import { api } from '../../api/client'
import type { TimeEntry } from '../../types'
import { startTimeOptions, durationOptions } from '../../utils/dates'

interface EntryFormProps {
  /** Existing entry to edit, or null to create a new one. */
  entry: TimeEntry | null
  /** Default date (YYYY-MM-DD) for a new entry. */
  defaultDate: string
  onClose: () => void
  onSaved: () => void
}

export default function EntryForm({ entry, defaultDate, onClose, onSaved }: EntryFormProps) {
  const isEdit = entry !== null
  const [date, setDate] = useState(entry?.date ?? defaultDate)
  const [startMinutes, setStartMinutes] = useState(entry?.start_minutes ?? 9 * 60)
  const [durationMinutes, setDurationMinutes] = useState(entry?.duration_minutes ?? 30)
  const [title, setTitle] = useState(entry?.title ?? '')
  const [description, setDescription] = useState(entry?.description ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const durations = durationOptions(startMinutes)

  const handleStartChange = (value: number) => {
    setStartMinutes(value)
    // Keep the duration valid (can't run past midnight).
    const maxDuration = 24 * 60 - value
    if (durationMinutes > maxDuration) setDurationMinutes(maxDuration)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!title.trim()) {
      setError('Please enter a title.')
      return
    }
    setSaving(true)
    const payload = {
      date,
      start_minutes: startMinutes,
      duration_minutes: durationMinutes,
      title: title.trim(),
      description: description.trim() || null,
    }
    try {
      if (isEdit) {
        await api.put(`/api/time-entries/${entry!.id}`, payload)
      } else {
        await api.post('/api/time-entries/', payload)
      }
      onSaved()
    } catch {
      setError('Could not save the entry. Please try again.')
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 px-0 sm:px-4"
      onClick={onClose}
    >
      <form
        onClick={e => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full sm:max-w-md bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-t-2xl sm:rounded-2xl p-4 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          {isEdit ? 'Edit entry' : 'Add time'}
        </h2>

        {error && <p className="text-[var(--danger)] text-sm">{error}</p>}

        <div className="space-y-1">
          <label className="text-xs text-[var(--text-muted)]">Date</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            required
          />
        </div>

        <div className="flex gap-3">
          <div className="flex-1 space-y-1">
            <label className="text-xs text-[var(--text-muted)]">Start</label>
            <select
              value={startMinutes}
              onChange={e => handleStartChange(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            >
              {startTimeOptions().map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 space-y-1">
            <label className="text-xs text-[var(--text-muted)]">Duration</label>
            <select
              value={durationMinutes}
              onChange={e => setDurationMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            >
              {durations.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--text-muted)]">Title</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="What did you work on?"
            maxLength={200}
            className="w-full px-3 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] rounded text-[var(--text-primary)] min-h-[44px] sm:min-h-0"
            autoFocus
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--text-muted)]">Description (optional)</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Add a brief note..."
            maxLength={2000}
            rows={3}
            className="w-full px-3 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] rounded text-[var(--text-primary)] resize-none"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 bg-[var(--bg-raised)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded font-medium min-h-[44px] sm:min-h-0"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded font-medium min-h-[44px] sm:min-h-0 disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add entry'}
          </button>
        </div>
      </form>
    </div>
  )
}
