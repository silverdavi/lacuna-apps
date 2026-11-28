// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
// FSRS-4.5 spaced-repetition scheduler (reference: open-spaced-repetition/ts-fsrs, MIT).

export type CardState = 'new' | 'learning' | 'review' | 'relearning'
export type Rating = 1 | 2 | 3 | 4 // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface FsrsMemory {
  state: CardState
  due: number // epoch ms
  stability: number // days
  difficulty: number // 1..10
  reps: number
  lapses: number
  lastReview: number | null // epoch ms
}

const DAY_MS = 86_400_000
const MIN_MS = 60_000

// FSRS-4.5 default weights (w0..w16)
const W = [
  0.4072, 1.1829, 3.1262, 15.4722,
  7.2102, 0.5316, 1.0651, 0.0234,
  1.616, 0.1544, 1.0824, 1.9813,
  0.0953, 0.2975, 2.2042, 0.2407,
  2.9466,
]

const REQUEST_RETENTION = 0.9

function clampDifficulty(d: number): number {
  return Math.max(1, Math.min(10, d))
}

export function createNewMemory(now: number): FsrsMemory {
  return {
    state: 'new',
    due: now,
    stability: 0,
    difficulty: 5,
    reps: 0,
    lapses: 0,
    lastReview: null,
  }
}

export function retrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0
  return (1 + elapsedDays / (9 * stability)) ** -1
}

function nextIntervalDays(stability: number): number {
  const ivl = Math.round(9 * stability * (1 / REQUEST_RETENTION - 1))
  return Math.max(1, Math.min(3650, ivl))
}

export interface SchedulePreview {
  rating: Rating
  label: string
  intervalText: string
  next: FsrsMemory
}

export function scheduleRating(mem: FsrsMemory, rating: Rating, now: number): SchedulePreview {
  const label =
    rating === 1 ? 'Again' : rating === 2 ? 'Hard' : rating === 3 ? 'Good' : 'Easy'

  if (mem.state === 'new' || mem.reps === 0) {
    const s0 = W[rating - 1]
    const d0 = clampDifficulty(W[4] - Math.exp(W[5] * (rating - 1)) + 1)
    if (rating === 1) {
      return {
        rating,
        label,
        intervalText: '1m',
        next: {
          state: 'learning',
          due: now + 1 * MIN_MS,
          stability: s0,
          difficulty: d0,
          reps: 1,
          lapses: mem.lapses,
          lastReview: now,
        },
      }
    }
    if (rating === 2) {
      return {
        rating,
        label,
        intervalText: '10m',
        next: {
          state: 'learning',
          due: now + 10 * MIN_MS,
          stability: s0,
          difficulty: d0,
          reps: 1,
          lapses: mem.lapses,
          lastReview: now,
        },
      }
    }
    const days = nextIntervalDays(s0)
    return {
      rating,
      label,
      intervalText: formatIntervalDays(days),
      next: {
        state: 'review',
        due: now + days * DAY_MS,
        stability: s0,
        difficulty: d0,
        reps: 1,
        lapses: mem.lapses,
        lastReview: now,
      },
    }
  }

  const elapsed = mem.lastReview ? Math.max(0, (now - mem.lastReview) / DAY_MS) : 0
  const r = retrievability(elapsed, Math.max(0.1, mem.stability))
  const d0Good = clampDifficulty(W[4] - Math.exp(W[5] * 2) + 1)
  const nextD = clampDifficulty(
    W[7] * d0Good + (1 - W[7]) * (mem.difficulty - W[6] * (rating - 3)),
  )

  if (rating === 1) {
    // Lapse / forget
    const nextS = Math.max(
      0.1,
      W[11] *
        nextD ** -W[12] *
        ((mem.stability + 1) ** W[13] - 1) *
        Math.exp(W[14] * (1 - r)),
    )
    return {
      rating,
      label,
      intervalText: '10m',
      next: {
        state: 'relearning',
        due: now + 10 * MIN_MS,
        stability: nextS,
        difficulty: nextD,
        reps: mem.reps + 1,
        lapses: mem.lapses + 1,
        lastReview: now,
      },
    }
  }

  // Successful recall
  const hardPenalty = rating === 2 ? W[15] : 1
  const easyBonus = rating === 4 ? W[16] : 1
  const gain =
    Math.exp(W[8]) *
    (11 - nextD) *
    Math.max(0.1, mem.stability) ** -W[9] *
    (Math.exp(W[10] * (1 - r)) - 1) *
    hardPenalty *
    easyBonus
  const nextS = Math.max(0.1, mem.stability * (1 + gain))
  const days = nextIntervalDays(nextS)

  return {
    rating,
    label,
    intervalText: formatIntervalDays(days),
    next: {
      state: 'review',
      due: now + days * DAY_MS,
      stability: nextS,
      difficulty: nextD,
      reps: mem.reps + 1,
      lapses: mem.lapses,
      lastReview: now,
    },
  }
}

export function previewAllRatings(mem: FsrsMemory, now: number): SchedulePreview[] {
  return [1, 2, 3, 4].map((r) => scheduleRating(mem, r as Rating, now))
}

export function formatIntervalDays(days: number): string {
  if (days < 1) return '<1d'
  if (days < 30) return `${days}d`
  if (days < 365) return `${(days / 30).toFixed(1)}mo`
  return `${(days / 365).toFixed(1)}y`
}

const CLOZE_RE = /\{\{c\d+::([^}]+)\}\}/g

export function isClozeText(text: string): boolean {
  return /\{\{c\d+::[^}]+\}\}/.test(text)
}

export function renderClozePrompt(text: string): string {
  return text.replace(CLOZE_RE, '[ ... ]')
}

export function renderClozeAnswer(text: string): string {
  return text.replace(CLOZE_RE, '$1')
}
