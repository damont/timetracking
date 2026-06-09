export interface User {
  id: string
  name: string
  email: string
}

export interface TimeEntry {
  id: string
  date: string // YYYY-MM-DD
  start_minutes: number // minutes from midnight, multiple of 30
  duration_minutes: number // multiple of 30
  title: string
  description: string | null
  created_at: string
}

export interface TimeEntryCreate {
  date: string
  start_minutes: number
  duration_minutes: number
  title: string
  description?: string | null
}
