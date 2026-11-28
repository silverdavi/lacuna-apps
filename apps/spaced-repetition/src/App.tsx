// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  Actions,
  AppShell,
  Button,
  Card,
  Checkbox,
  EmptyState,
  ErrorState,
  FormGrid,
  Keys,
  Kpi,
  KpiRow,
  List,
  Pills,
  PrimaryButton,
  Rail,
  Row,
  Table,
  TextInput,
} from '@lacuna/ui'
import { parseCsv, toCsv } from '@lacuna/csv-parse'
import { openFile, saveJSON, saveText } from '@lacuna/file-save-open'
import {
  createNewMemory,
  formatIntervalDays,
  isClozeText,
  previewAllRatings,
  renderClozeAnswer,
  renderClozePrompt,
  scheduleRating,
  type Rating,
} from './fsrs'
import { createSeedWorkspace, type FlashCard, type SrsWorkspace } from './model'
import { srsStore } from './host'

type ViewTab = 'Study' | 'Browse' | 'Add Card'
const VIEW_TABS: ViewTab[] = ['Study', 'Browse', 'Add Card']

export function App() {
  const [workspace, setWorkspace] = useState<SrsWorkspace>(() => srsStore.get())
  const [view, setView] = useState<ViewTab>('Study')
  const [revealed, setRevealed] = useState<boolean>(false)
  const [cramMode, setCramMode] = useState<boolean>(false)
  const [search, setSearch] = useState<string>('')
  const [notice, setNotice] = useState<string>('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Add card form
  const [frontDraft, setFrontDraft] = useState('')
  const [backDraft, setBackDraft] = useState('')
  const [tagsDraft, setTagsDraft] = useState('')
  const [cardError, setCardError] = useState<string | null>(null)

  // Add deck form
  const [newDeckName, setNewDeckName] = useState('')

  const csvInputRef = useRef<HTMLInputElement | null>(null)
  const jsonInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    srsStore.set(workspace)
  }, [workspace])

  const activeDeck =
    workspace.decks.find((d) => d.id === workspace.activeDeckId) ?? workspace.decks[0]
  const deckCards = useMemo(
    () => workspace.cards.filter((c) => c.deckId === activeDeck.id),
    [workspace.cards, activeDeck.id],
  )

  const now = Date.now()
  const dueQueue = useMemo(() => {
    const list = cramMode
      ? deckCards
      : deckCards.filter((c) => c.memory.due <= now)
    return [...list].sort((a, b) => a.memory.due - b.memory.due)
  }, [deckCards, cramMode, now])

  const currentCard: FlashCard | null = dueQueue[0] ?? null
  const ratingPreviews = useMemo(
    () => (currentCard ? previewAllRatings(currentCard.memory, now) : []),
    [currentCard, now],
  )

  // Keyboard shortcuts in Study mode
  useEffect(() => {
    if (view !== 'Study' || !currentCard) return
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === ' ' && !revealed) {
        e.preventDefault()
        setRevealed(true)
      } else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault()
        handleRate(Number(e.key) as Rating)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, currentCard, revealed])

  function handleRate(rating: Rating) {
    if (!currentCard) return
    const scheduled = scheduleRating(currentCard.memory, rating, Date.now())
    setWorkspace((w) => ({
      ...w,
      cards: w.cards.map((c) =>
        c.id === currentCard.id ? { ...c, memory: scheduled.next } : c,
      ),
      reviews: [
        ...w.reviews,
        { cardId: currentCard.id, rating, timestamp: Date.now() },
      ],
    }))
    setRevealed(false)
    setNotice(`Rated ${scheduled.label} · next in ${scheduled.intervalText}`)
  }

  function handleAddCard() {
    const f = frontDraft.trim()
    const b = backDraft.trim()
    if (!f) {
      setCardError('Enter a front prompt (supports {{c1::cloze}} syntax).')
      return
    }
    if (!b && !isClozeText(f)) {
      setCardError('Enter a back answer or use {{c1::cloze}} syntax on the front.')
      return
    }
    setCardError(null)
    const id = `C${Date.now()}`
    const card: FlashCard = {
      id,
      deckId: activeDeck.id,
      front: f,
      back: b || renderClozeAnswer(f),
      tags: tagsDraft
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      memory: createNewMemory(Date.now() - 1000),
    }
    setWorkspace((w) => ({ ...w, cards: [...w.cards, card] }))
    setFrontDraft('')
    setBackDraft('')
    setTagsDraft('')
    setNotice(`Added card to ${activeDeck.name}`)
  }

  function handleDeleteCard(id: string) {
    setWorkspace((w) => ({ ...w, cards: w.cards.filter((c) => c.id !== id) }))
    setNotice('Deleted card')
  }

  function handleAddDeck() {
    const name = newDeckName.trim()
    if (!name) return
    const id = `deck-${Date.now()}`
    setWorkspace((w) => ({
      ...w,
      activeDeckId: id,
      decks: [...w.decks, { id, name, description: 'Custom study deck' }],
    }))
    setNewDeckName('')
    setRevealed(false)
    setNotice(`Created deck ${name}`)
  }

  function handleExportCsv() {
    const header = ['Front', 'Back', 'Tags', 'State', 'Stability (d)', 'Difficulty']
    const rows = deckCards.map((c) => [
      c.front,
      c.back,
      c.tags.join(', '),
      c.memory.state,
      c.memory.stability.toFixed(2),
      c.memory.difficulty.toFixed(2),
    ])
    const slug = activeDeck.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'deck'
    saveText(toCsv([header, ...rows]), {
      filename: `${slug}.csv`,
      mimeType: 'text/csv;charset=utf-8',
    })
    setNotice(`Exported ${slug}.csv`)
  }

  function handleExportJson() {
    saveJSON(workspace, { filename: 'spaced-repetition.json' })
    setNotice('Exported spaced-repetition.json')
  }

  async function handleImportCsv(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const res = await openFile(file, 'text')
    if (!res.ok) {
      setErrorMsg(`Could not read CSV: ${res.error}`)
      return
    }
    const parsed = parseCsv(res.data as string)
    const imported: FlashCard[] = []
    parsed.rows.forEach((row, idx) => {
      if (idx === 0 && row[0]?.toLowerCase() === 'front') return
      const front = (row[0] ?? '').trim()
      const back = (row[1] ?? '').trim()
      if (!front || !back) return
      imported.push({
        id: `C${Date.now()}-${idx}`,
        deckId: activeDeck.id,
        front,
        back,
        tags: (row[2] ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        memory: createNewMemory(Date.now() - 1000),
      })
    })
    if (imported.length === 0) {
      setErrorMsg('No valid Front,Back rows found in CSV.')
      return
    }
    setWorkspace((w) => ({ ...w, cards: [...w.cards, ...imported] }))
    setErrorMsg(null)
    setNotice(`Imported ${imported.length} cards into ${activeDeck.name}`)
  }

  async function handleImportJson(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const res = await openFile(file, 'json')
    if (!res.ok) {
      setErrorMsg(`Could not import JSON: ${res.error}`)
      return
    }
    const data = res.data as Partial<SrsWorkspace>
    if (!data || !Array.isArray(data.decks) || !Array.isArray(data.cards) || data.decks.length === 0) {
      setErrorMsg('File is not a valid Spaced Repetition backup.')
      return
    }
    setWorkspace({
      activeDeckId: data.activeDeckId ?? data.decks[0].id,
      decks: data.decks,
      cards: data.cards,
      reviews: Array.isArray(data.reviews) ? data.reviews : [],
    })
    setErrorMsg(null)
    setNotice(`Loaded ${data.cards.length} cards`)
  }

  const totalReviews = workspace.reviews.length
  const passedReviews = workspace.reviews.filter((r) => r.rating >= 2).length
  const retentionPct = totalReviews > 0 ? Math.round((passedReviews / totalReviews) * 100) : 100
  const reviewedCards = deckCards.filter((c) => c.memory.stability > 0)
  const avgStability =
    reviewedCards.length > 0
      ? reviewedCards.reduce((s, c) => s + c.memory.stability, 0) / reviewedCards.length
      : 0

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return deckCards
    return deckCards.filter(
      (c) =>
        c.front.toLowerCase().includes(q) ||
        c.back.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q)),
    )
  }, [deckCards, search])

  const statusText = [
    notice,
    `${activeDeck.name}`,
    `${dueQueue.length} due`,
    `${totalReviews} reviews`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <AppShell
      name="Spaced Repetition"
      icon="school"
      hue="teal"
      category="Personal"
      meta={`${workspace.decks.length} decks · ${workspace.cards.length} cards`}
      status={statusText}
      actions={
        <Actions>
          <Button kind="secondary" onClick={handleExportCsv}>Export CSV</Button>
          <Button kind="secondary" onClick={handleExportJson}>Export JSON</Button>
        </Actions>
      }
      side={
        <>
          <Rail title="Decks">
            <List label="Study decks">
              {workspace.decks.map((d) => {
                const count = workspace.cards.filter((c) => c.deckId === d.id).length
                const due = workspace.cards.filter(
                  (c) => c.deckId === d.id && c.memory.due <= now,
                ).length
                return (
                  <Row
                    key={d.id}
                    title={d.name}
                    value={d.id === activeDeck.id ? `Active · ${due}/${count}` : `${due}/${count}`}
                    onClick={() => {
                      setWorkspace((w) => ({ ...w, activeDeckId: d.id }))
                      setRevealed(false)
                    }}
                  />
                )
              })}
            </List>
            <div className="sr-rail-stack">
              <TextInput
                label="New deck name"
                placeholder="e.g. Spanish Verbs"
                value={newDeckName}
                onChange={setNewDeckName}
              />
              <Button kind="secondary" onClick={handleAddDeck}>Create deck</Button>
            </div>
          </Rail>

          <Rail title="Import & Reset">
            <div className="sr-rail-stack">
              <Button kind="ghost" onClick={() => csvInputRef.current?.click()}>Import CSV</Button>
              <Button kind="ghost" onClick={() => jsonInputRef.current?.click()}>Import JSON</Button>
              <Button
                kind="ghost"
                onClick={() => {
                  setWorkspace(createSeedWorkspace())
                  setRevealed(false)
                  setNotice('Reset sample decks')
                }}
              >
                Reset sample decks
              </Button>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                aria-label="Import cards CSV"
                className="sr-file-hidden"
                onChange={handleImportCsv}
              />
              <input
                ref={jsonInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="Import workspace JSON"
                className="sr-file-hidden"
                onChange={handleImportJson}
              />
            </div>
          </Rail>

          <Rail title="Study Keys">
            <Keys
              items={[
                ['Space', 'Show answer'],
                ['1', 'Again'],
                ['2', 'Hard'],
                ['3', 'Good'],
                ['4', 'Easy'],
              ]}
            />
          </Rail>
        </>
      }
    >
      {errorMsg && <ErrorState title="Deck error" detail={errorMsg} />}

      <Card mono="FSRS Metrics" title={activeDeck.name}>
        <KpiRow>
          <Kpi value={String(dueQueue.length)} label="Due Now" accent />
          <Kpi value={String(totalReviews)} label="Reviewed" />
          <Kpi value={`${retentionPct}%`} label="Retention" />
          <Kpi value={avgStability > 0 ? `${avgStability.toFixed(1)}d` : '—'} label="Avg Stability" />
        </KpiRow>
      </Card>

      <Card mono="Workspace" title={view}>
        <div className="sr-tabs">
          <Pills
            items={VIEW_TABS}
            active={view}
            onSelect={(v) => {
              setView(v as ViewTab)
              setRevealed(false)
            }}
          />
          {view === 'Study' && (
            <Checkbox
              label="Cram mode (study all)"
              checked={cramMode}
              onChange={(c) => {
                setCramMode(c)
                setRevealed(false)
              }}
            />
          )}
        </div>

        {view === 'Study' && (
          currentCard ? (
            <div className="sr-flashcard" data-card-id={currentCard.id}>
              <div className="sr-card-meta">
                <span>
                  {currentCard.memory.state.toUpperCase()} · Reps {currentCard.memory.reps} · Difficulty {currentCard.memory.difficulty.toFixed(1)}
                </span>
                <span>{currentCard.tags.join(', ') || 'untagged'}</span>
              </div>

              <p className="sr-prompt">
                {isClozeText(currentCard.front)
                  ? revealed
                    ? renderClozeAnswer(currentCard.front)
                    : renderClozePrompt(currentCard.front)
                  : currentCard.front}
              </p>

              {!revealed ? (
                <Actions>
                  <PrimaryButton onClick={() => setRevealed(true)}>Show answer</PrimaryButton>
                </Actions>
              ) : (
                <div className="sr-answer-box">
                  <div className="sr-answer-label">Answer</div>
                  <p className="sr-answer-text">{currentCard.back}</p>

                  <div className="sr-ratings" role="group" aria-label="Rate recall">
                    {ratingPreviews.map((p) => (
                      <button
                        key={p.rating}
                        type="button"
                        className={`sr-rate-btn${p.rating === 3 ? ' good' : ''}`}
                        onClick={() => handleRate(p.rating)}
                      >
                        <span className="sr-rate-name">{p.label}</span>
                        <span className="sr-rate-ivl">{p.intervalText}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              mono="Caught up"
              title="No cards due in this deck"
              detail="Enable cram mode to review all cards ahead of schedule, or add new cards."
              actionLabel="Enable cram mode"
              onAction={() => setCramMode(true)}
            />
          )
        )}

        {view === 'Browse' && (
          <div className="sr-rail-stack">
            <TextInput
              label="Filter cards"
              placeholder="Search prompt, answer, or tag"
              value={search}
              onChange={setSearch}
            />
            <Table
              label="Deck cards"
              columns={[
                { key: 'front', label: 'Front' },
                { key: 'state', label: 'State' },
                { key: 'stability', label: 'Stability', num: true },
                { key: 'reps', label: 'Reps', num: true },
                { key: 'action', label: 'Action' },
              ]}
              rows={filteredCards.map((c) => ({
                cells: {
                  front: c.front.length > 64 ? `${c.front.slice(0, 63)}…` : c.front,
                  state: c.memory.state,
                  stability: c.memory.stability > 0 ? formatIntervalDays(Math.round(c.memory.stability)) : 'New',
                  reps: String(c.memory.reps),
                  action: (
                    <Button kind="danger" onClick={() => handleDeleteCard(c.id)}>
                      Delete
                    </Button>
                  ),
                },
              }))}
              empty="No cards match this filter."
            />
          </div>
        )}

        {view === 'Add Card' && (
          <div className="sr-rail-stack">
            <FormGrid>
              <TextInput
                label="Front prompt (supports {{c1::cloze}})"
                rows={3}
                value={frontDraft}
                onChange={setFrontDraft}
                error={cardError}
              />
              <TextInput
                label="Back answer / explanation"
                rows={3}
                value={backDraft}
                onChange={setBackDraft}
              />
              <TextInput
                label="Tags (comma-separated)"
                placeholder="e.g. algorithms, graphs"
                value={tagsDraft}
                onChange={setTagsDraft}
              />
            </FormGrid>
            <Actions>
              <PrimaryButton onClick={handleAddCard}>Add card</PrimaryButton>
            </Actions>
          </div>
        )}
      </Card>
    </AppShell>
  )
}
