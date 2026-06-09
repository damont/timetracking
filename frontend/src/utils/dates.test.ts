import { describe, it, expect } from 'vitest'
import {
  toISODate, fromISODate, weekStartFor, addDays, weekDays,
  weekdayName, weekRangeLabel, formatTime, formatDuration,
  startTimeOptions, durationOptions,
} from './dates'

describe('date helpers', () => {
  it('round-trips ISO dates in local time', () => {
    expect(toISODate(fromISODate('2026-06-08'))).toBe('2026-06-08')
  })

  it('weekStartFor returns the Sunday of the week (Sunday-start)', () => {
    // 2026-06-08 is a Monday; its week starts Sunday 2026-06-07.
    expect(weekStartFor('2026-06-08')).toBe('2026-06-07')
    // A Sunday maps to itself.
    expect(weekStartFor('2026-06-07')).toBe('2026-06-07')
    // A Saturday is the last day of the week starting the prior Sunday.
    expect(weekStartFor('2026-06-13')).toBe('2026-06-07')
  })

  it('addDays handles month and year boundaries', () => {
    expect(addDays('2026-06-07', 7)).toBe('2026-06-14')
    expect(addDays('2026-06-07', -7)).toBe('2026-05-31')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('weekDays returns 7 days Sun..Sat', () => {
    const days = weekDays('2026-06-07')
    expect(days).toHaveLength(7)
    expect(days[0]).toBe('2026-06-07')
    expect(days[6]).toBe('2026-06-13')
    expect(weekdayName(days[0])).toBe('Sunday')
    expect(weekdayName(days[6])).toBe('Saturday')
  })

  it('weekRangeLabel formats same-month and cross-month ranges', () => {
    expect(weekRangeLabel('2026-06-07')).toBe('Jun 7 – 13, 2026')
    expect(weekRangeLabel('2026-06-28')).toBe('Jun 28 – Jul 4, 2026')
  })

  it('formatTime renders 12-hour clock', () => {
    expect(formatTime(0)).toBe('12:00 AM')
    expect(formatTime(540)).toBe('9:00 AM')
    expect(formatTime(750)).toBe('12:30 PM')
    expect(formatTime(1410)).toBe('11:30 PM')
  })

  it('formatDuration renders hours and minutes', () => {
    expect(formatDuration(30)).toBe('30m')
    expect(formatDuration(60)).toBe('1h')
    expect(formatDuration(90)).toBe('1h 30m')
  })

  it('startTimeOptions has 48 half-hour slots', () => {
    const opts = startTimeOptions()
    expect(opts).toHaveLength(48)
    expect(opts[0].value).toBe(0)
    expect(opts[47].value).toBe(1410)
  })

  it('durationOptions never lets an entry run past midnight', () => {
    // Starting at 23:00 (1380) leaves room for only a 30m and 60m option.
    const opts = durationOptions(1380)
    expect(opts.map(o => o.value)).toEqual([30, 60])
    // Starting at midnight allows a full day.
    expect(durationOptions(0).at(-1)!.value).toBe(1440)
  })
})
