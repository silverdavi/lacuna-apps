// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
import { createNewMemory, type FsrsMemory, type Rating } from './fsrs'

export interface FlashCard {
  id: string
  deckId: string
  front: string
  back: string
  tags: string[]
  memory: FsrsMemory
}

export interface Deck {
  id: string
  name: string
  description: string
}

export interface ReviewEntry {
  cardId: string
  rating: Rating
  timestamp: number
}

export interface SrsWorkspace {
  activeDeckId: string
  decks: Deck[]
  cards: FlashCard[]
  reviews: ReviewEntry[]
}

export function createSeedWorkspace(now = Date.now()): SrsWorkspace {
  const mk = (
    id: string,
    deckId: string,
    front: string,
    back: string,
    tags: string[],
  ): FlashCard => ({
    id,
    deckId,
    front,
    back,
    tags,
    memory: createNewMemory(now - 60_000),
  })

  return {
    activeDeckId: 'sys-design',
    decks: [
      { id: 'sys-design', name: 'System Design', description: 'Distributed systems, storage, and reliability fundamentals' },
      { id: 'ts-web', name: 'TypeScript & Web', description: 'Language semantics, browser APIs, and accessibility' },
      { id: 'geography', name: 'World Geography', description: 'Capitals, rivers, and physical landmarks' },
    ],
    cards: [
      mk('C1', 'sys-design', 'What does the CAP theorem state for a distributed data store during a network partition?', 'It must choose between Consistency (every read receives the most recent write) and Availability (every request receives a non-error response).', ['distributed', 'cap']),
      mk('C2', 'sys-design', 'In {{c1::Consistent Hashing}}, adding or removing a node only remaps approximately K/N keys.', 'Consistent Hashing maps both nodes and keys onto a hash ring to minimize key movement on topology changes.', ['hashing', 'cloze']),
      mk('C3', 'sys-design', 'What is the purpose of a Write-Ahead Log (WAL)?', 'Persist mutations sequentially to durable storage before applying them to in-memory or B-tree structures so crashes can be replayed safely.', ['storage', 'databases']),
      mk('C4', 'sys-design', 'How does a Circuit Breaker protect downstream services?', 'After consecutive failures exceed a threshold, it opens to fail fast without hammering the unhealthy dependency, then probes in half-open state.', ['reliability']),
      mk('C5', 'sys-design', 'In {{c1::CRDTs (Conflict-free Replicated Data Types)}}, replicas merge concurrent updates deterministically without central coordination.', 'CRDTs rely on commutative, associative, and idempotent merge operations.', ['local-first', 'cloze']),
      mk('C6', 'ts-web', 'What is the difference between `unknown` and `any` in TypeScript?', '`unknown` is type-safe: you must narrow its type before performing operations, whereas `any` disables type checking completely.', ['typescript']),
      mk('C7', 'ts-web', 'What does `aria-live="polite"` instruct a screen reader to do?', 'Announce dynamic updates when the user is idle without interrupting current speech.', ['a11y']),
      mk('C8', 'ts-web', 'In CSS, {{c1::box-sizing: border-box}} includes padding and border inside the declared width and height.', 'This prevents padding from expanding an element beyond its grid or flex track.', ['css', 'cloze']),
      mk('C9', 'geography', 'What is the capital city of Australia?', 'Canberra (chosen in 1908 as a compromise between Sydney and Melbourne).', ['capitals']),
      mk('C10', 'geography', 'Which river flows through the most countries in the world?', 'The Danube, flowing through or bordering 10 European countries.', ['rivers']),
    ],
    reviews: [],
  }
}
