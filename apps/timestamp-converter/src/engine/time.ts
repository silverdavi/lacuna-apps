// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.

export interface TimestampBreakdown {
  date: Date
  detectedUnit: string
  epochSec: number
  epochMs: number
  epochUs: string
  epochNs: string
  isoUtc: string
  rfc2822: string
  isoWeek: number
  dayOfYear: number
  zones: Array<{ zone: string; label: string; formatted: string }>
}

const WORLD_ZONES = [
  { zone: 'UTC', label: 'UTC' },
  { zone: 'America/New_York', label: 'New York' },
  { zone: 'America/Los_Angeles', label: 'Los Angeles' },
  { zone: 'Europe/London', label: 'London' },
  { zone: 'Europe/Berlin', label: 'Berlin' },
  { zone: 'Asia/Jerusalem', label: 'Jerusalem' },
  { zone: 'Asia/Tokyo', label: 'Tokyo' },
]

function getIsoWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

function getDayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  return Math.floor((date.getTime() - start) / 86400000)
}

export function parseTimestampInput(raw: string): { date: Date; detectedUnit: string } {
  const s = raw.trim()
  if (!s) throw new Error('Enter a Unix timestamp or ISO/RFC date string')

  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const n = Number(s)
    if (!Number.isFinite(n)) throw new Error('Numeric timestamp out of range')
    const abs = Math.abs(n)
    if (abs >= 1e17) return { date: new Date(n / 1e6), detectedUnit: 'Nanoseconds' }
    if (abs >= 1e14) return { date: new Date(n / 1e3), detectedUnit: 'Microseconds' }
    if (abs >= 1e11) return { date: new Date(n), detectedUnit: 'Milliseconds' }
    return { date: new Date(n * 1000), detectedUnit: 'Seconds' }
  }

  const parsed = new Date(s)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Could not parse date. Try ISO 8601 (2026-11-28T12:00:00Z) or Unix epoch.')
  }
  return { date: parsed, detectedUnit: 'Date String' }
}

export function describeTimestamp(raw: string): TimestampBreakdown {
  const { date, detectedUnit } = parseTimestampInput(raw)
  const ms = date.getTime()
  const sec = Math.floor(ms / 1000)

  const zones = WORLD_ZONES.map((z) => {
    let formatted = date.toUTCString()
    try {
      formatted = new Intl.DateTimeFormat('en-US', {
        timeZone: z.zone,
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZoneName: 'short',
      }).format(date)
    } catch {
      formatted = date.toISOString()
    }
    return { ...z, formatted }
  })

  return {
    date,
    detectedUnit,
    epochSec: sec,
    epochMs: ms,
    epochUs: `${ms}000`,
    epochNs: `${ms}000000`,
    isoUtc: date.toISOString(),
    rfc2822: date.toUTCString(),
    isoWeek: getIsoWeek(date),
    dayOfYear: getDayOfYear(date),
    zones,
  }
}
