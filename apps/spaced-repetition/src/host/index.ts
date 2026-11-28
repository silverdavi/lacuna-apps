// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
import { createMockValue } from '@lacuna/host-mock'
import { createSeedWorkspace, type SrsWorkspace } from '../model'

function isValidWorkspace(v: unknown): v is SrsWorkspace {
  if (!v || typeof v !== 'object') return false
  const w = v as Partial<SrsWorkspace>
  return (
    typeof w.activeDeckId === 'string' &&
    Array.isArray(w.decks) &&
    w.decks.length > 0 &&
    Array.isArray(w.cards) &&
    Array.isArray(w.reviews)
  )
}

export const srsStore = createMockValue<SrsWorkspace>({
  key: 'lacuna:spaced-repetition:workspace:v1',
  fallback: createSeedWorkspace(),
  validate: isValidWorkspace,
})
