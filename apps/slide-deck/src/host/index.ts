// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
import { createMockValue } from '@lacuna/host-mock'
import { createDeckTemplate, type Deck } from '../model'

function isValidDeck(v: unknown): v is Deck {
  if (!v || typeof v !== 'object') return false
  const d = v as Partial<Deck>
  return typeof d.title === 'string' && Array.isArray(d.slides) && d.slides.length > 0
}

export const deckStore = createMockValue<Deck>({
  key: 'lacuna:slide-deck:deck:v1',
  fallback: createDeckTemplate('pitch'),
  validate: isValidDeck,
})
