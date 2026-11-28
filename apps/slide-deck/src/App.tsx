// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  Actions,
  AppShell,
  Button,
  Card,
  Checkbox,
  ErrorState,
  FormGrid,
  Keys,
  List,
  PrimaryButton,
  Rail,
  Row,
  Select,
  TextInput,
} from '@lacuna/ui'
import { openFile, saveJSON, saveText } from '@lacuna/file-save-open'
import { useUndoStack } from '@lacuna/use-undo-stack'
import {
  createDeckTemplate,
  DECK_TEMPLATES,
  deckToMarkdown,
  deckToStandaloneHtml,
  LAYOUT_OPTIONS,
  type Deck,
  type DeckTemplateId,
  type Slide,
  type SlideLayout,
} from './model'
import { SlideView } from './SlideView'
import { deckStore } from './host'

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function App() {
  const initialDeck = useMemo(() => deckStore.get(), [])
  const stack = useUndoStack<Deck>(initialDeck, { limit: 60 })
  const deck = stack.value

  const [activeIndex, setActiveIndex] = useState<number>(0)
  const [presenting, setPresenting] = useState<boolean>(false)
  const [showNotesInPresent, setShowNotesInPresent] = useState<boolean>(true)
  const [elapsedSec, setElapsedSec] = useState<number>(0)
  const [templateChoice, setTemplateChoice] = useState<DeckTemplateId>('pitch')
  const [notice, setNotice] = useState<string>('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const jsonInputRef = useRef<HTMLInputElement | null>(null)

  const safeIndex = Math.max(0, Math.min(activeIndex, deck.slides.length - 1))
  const currentSlide = deck.slides[safeIndex]

  useEffect(() => {
    deckStore.set(deck)
  }, [deck])

  // Presenter timer + keyboard navigation
  useEffect(() => {
    if (!presenting) return
    setElapsedSec(0)
    const timer = window.setInterval(() => setElapsedSec((t) => t + 1), 1000)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setPresenting(false)
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        setActiveIndex((i) => Math.min(deck.slides.length - 1, i + 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setActiveIndex((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [presenting, deck.slides.length])

  function updateCurrentSlide(patch: Partial<Slide>) {
    stack.set((d) => ({
      ...d,
      slides: d.slides.map((s, idx) => (idx === safeIndex ? { ...s, ...patch } : s)),
    }))
  }

  function addSlide() {
    const nextNum = deck.slides.length + 1
    const slide: Slide = {
      id: `S${Date.now()}`,
      layout: 'bullets',
      kicker: `SLIDE ${nextNum}`,
      heading: `New Slide ${nextNum}`,
      body: 'First key point\nSecond key point',
      secondary: '',
      notes: '',
    }
    stack.set((d) => ({
      ...d,
      slides: [...d.slides.slice(0, safeIndex + 1), slide, ...d.slides.slice(safeIndex + 1)],
    }))
    setActiveIndex(safeIndex + 1)
    setNotice(`Added slide ${safeIndex + 2}`)
  }

  function duplicateSlide() {
    const copy: Slide = { ...currentSlide, id: `S${Date.now()}`, heading: `${currentSlide.heading} (Copy)` }
    stack.set((d) => ({
      ...d,
      slides: [...d.slides.slice(0, safeIndex + 1), copy, ...d.slides.slice(safeIndex + 1)],
    }))
    setActiveIndex(safeIndex + 1)
    setNotice('Duplicated slide')
  }

  function moveSlide(delta: -1 | 1) {
    const target = safeIndex + delta
    if (target < 0 || target >= deck.slides.length) return
    stack.set((d) => {
      const arr = [...d.slides]
      const [item] = arr.splice(safeIndex, 1)
      arr.splice(target, 0, item)
      return { ...d, slides: arr }
    })
    setActiveIndex(target)
    setNotice(`Moved slide to position ${target + 1}`)
  }

  function deleteSlide() {
    if (deck.slides.length <= 1) return
    stack.set((d) => ({
      ...d,
      slides: d.slides.filter((_, idx) => idx !== safeIndex),
    }))
    setActiveIndex(Math.max(0, safeIndex - 1))
    setNotice('Deleted slide')
  }

  function handleLoadTemplate() {
    const next = createDeckTemplate(templateChoice)
    stack.set(next)
    setActiveIndex(0)
    setErrorMsg(null)
    setNotice(`Loaded ${next.title}`)
  }

  function handleExportHtml() {
    saveText(deckToStandaloneHtml(deck), {
      filename: 'presentation.html',
      mimeType: 'text/html;charset=utf-8',
    })
    setNotice('Exported presentation.html')
  }

  function handleExportMarkdown() {
    saveText(deckToMarkdown(deck), {
      filename: 'presentation.md',
      mimeType: 'text/markdown;charset=utf-8',
    })
    setNotice('Exported presentation.md')
  }

  function handleExportJson() {
    saveJSON(deck, { filename: 'presentation.json' })
    setNotice('Exported presentation.json')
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
    const data = res.data as Partial<Deck>
    if (!data || typeof data.title !== 'string' || !Array.isArray(data.slides) || data.slides.length === 0) {
      setErrorMsg('File is not a valid Slide Deck JSON file.')
      return
    }
    stack.set({
      title: data.title,
      author: typeof data.author === 'string' ? data.author : '',
      slides: data.slides,
    })
    setActiveIndex(0)
    setErrorMsg(null)
    setNotice(`Imported ${data.slides.length} slides`)
  }

  const bodyHint =
    currentSlide.layout === 'metrics'
      ? 'One metric per line: Value | Label'
      : currentSlide.layout === 'bullets' || currentSlide.layout === 'two-col'
        ? 'One bullet per line'
        : currentSlide.layout === 'quote'
          ? 'Attribution / author'
          : 'Main content'

  const statusText = [
    notice,
    `Slide ${safeIndex + 1} of ${deck.slides.length}`,
    currentSlide.layout,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <AppShell
      name="Slide Deck"
      icon="slides"
      hue="rust"
      category="Productivity"
      meta={`${deck.title} · ${deck.slides.length} slides`}
      status={statusText}
      actions={
        <Actions>
          <Button kind="secondary" onClick={() => stack.undo()} disabled={!stack.canUndo}>Undo</Button>
          <Button kind="secondary" onClick={() => stack.redo()} disabled={!stack.canRedo}>Redo</Button>
          <Button kind="secondary" onClick={handleExportHtml}>Export HTML</Button>
          <Button kind="secondary" onClick={handleExportMarkdown}>Export MD</Button>
          <Button kind="secondary" onClick={handleExportJson}>Export JSON</Button>
          <PrimaryButton onClick={() => setPresenting(true)}>Present</PrimaryButton>
        </Actions>
      }
      side={
        <>
          <Rail title="Slides" note={`${deck.slides.length} total`}>
            <List label="Slide sorter">
              {deck.slides.map((s, idx) => (
                <Row
                  key={s.id}
                  title={`${idx + 1}. ${s.heading || 'Untitled'}`}
                  value={idx === safeIndex ? `Active · ${s.layout}` : s.layout}
                  onClick={() => setActiveIndex(idx)}
                />
              ))}
            </List>
            <Actions>
              <Button kind="secondary" onClick={addSlide}>Add slide</Button>
              <Button kind="ghost" onClick={duplicateSlide}>Duplicate</Button>
            </Actions>
          </Rail>

          <Rail title="Deck Templates">
            <div className="sd-rail-stack">
              <TextInput
                label="Deck title"
                value={deck.title}
                onChange={(v) => stack.set((d) => ({ ...d, title: v }))}
              />
              <Select
                label="Template"
                value={templateChoice}
                onChange={(v) => setTemplateChoice(v as DeckTemplateId)}
                options={DECK_TEMPLATES.map((t) => ({ value: t.id, label: t.label }))}
              />
              <Button kind="secondary" onClick={handleLoadTemplate}>Load template</Button>
              <Button kind="ghost" onClick={() => jsonInputRef.current?.click()}>Import JSON</Button>
              <input
                ref={jsonInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="Import deck JSON"
                className="sd-file-hidden"
                onChange={handleImportJson}
              />
            </div>
          </Rail>

          <Rail title="Presenter Keys">
            <Keys
              items={[
                ['→ / Space', 'Next slide'],
                ['←', 'Previous slide'],
                ['Esc', 'Exit presenter'],
              ]}
            />
          </Rail>
        </>
      }
    >
      {errorMsg && <ErrorState title="Deck error" detail={errorMsg} />}

      <Card mono={`Slide ${safeIndex + 1} of ${deck.slides.length}`} title={currentSlide.heading || 'Untitled slide'}>
        <SlideView slide={currentSlide} index={safeIndex} total={deck.slides.length} />

        <div className="sd-nav-bar">
          <Actions>
            <Button
              kind="secondary"
              disabled={safeIndex === 0}
              onClick={() => setActiveIndex(safeIndex - 1)}
            >
              Previous
            </Button>
            <Button
              kind="secondary"
              disabled={safeIndex >= deck.slides.length - 1}
              onClick={() => setActiveIndex(safeIndex + 1)}
            >
              Next
            </Button>
          </Actions>
          <Actions>
            <Button kind="ghost" disabled={safeIndex === 0} onClick={() => moveSlide(-1)}>
              Move up
            </Button>
            <Button
              kind="ghost"
              disabled={safeIndex >= deck.slides.length - 1}
              onClick={() => moveSlide(1)}
            >
              Move down
            </Button>
            <Button kind="danger" disabled={deck.slides.length <= 1} onClick={deleteSlide}>
              Delete slide
            </Button>
          </Actions>
        </div>
      </Card>

      <Card mono="Editor" title="Slide Content">
        <FormGrid>
          <Select
            label="Layout"
            value={currentSlide.layout}
            onChange={(v) => updateCurrentSlide({ layout: v as SlideLayout })}
            options={LAYOUT_OPTIONS}
          />
          <TextInput
            label="Kicker"
            value={currentSlide.kicker}
            onChange={(v) => updateCurrentSlide({ kicker: v })}
          />
          <TextInput
            label="Heading"
            value={currentSlide.heading}
            onChange={(v) => updateCurrentSlide({ heading: v })}
          />
        </FormGrid>

        <FormGrid>
          <TextInput
            label={`Body (${bodyHint})`}
            rows={4}
            value={currentSlide.body}
            onChange={(v) => updateCurrentSlide({ body: v })}
          />
          <TextInput
            label={currentSlide.layout === 'two-col' ? 'Right column' : 'Secondary caption'}
            rows={4}
            value={currentSlide.secondary}
            onChange={(v) => updateCurrentSlide({ secondary: v })}
          />
        </FormGrid>

        <TextInput
          label="Speaker notes"
          rows={2}
          value={currentSlide.notes}
          onChange={(v) => updateCurrentSlide({ notes: v })}
        />
      </Card>

      {presenting && (
        <div
          className="sd-presenter-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Presenter mode"
        >
          <div className="sd-presenter-bar">
            <span className="lc-mono lc-mono-sm">
              {deck.title} · Slide {safeIndex + 1} / {deck.slides.length} · {formatClock(elapsedSec)}
            </span>
            <Actions>
              <Checkbox
                label="Show notes"
                checked={showNotesInPresent}
                onChange={setShowNotesInPresent}
              />
              <Button
                kind="secondary"
                disabled={safeIndex === 0}
                onClick={() => setActiveIndex(safeIndex - 1)}
              >
                Prev slide
              </Button>
              <Button
                kind="secondary"
                disabled={safeIndex >= deck.slides.length - 1}
                onClick={() => setActiveIndex(safeIndex + 1)}
              >
                Next slide
              </Button>
              <Button kind="ink" onClick={() => setPresenting(false)}>Exit presenter</Button>
            </Actions>
          </div>

          <SlideView
            slide={currentSlide}
            index={safeIndex}
            total={deck.slides.length}
            presenting
          />

          <div className="sd-progress-track" aria-hidden>
            <div
              className="sd-progress-fill"
              style={{ width: `${((safeIndex + 1) / deck.slides.length) * 100}%` }}
            />
          </div>

          {showNotesInPresent && (
            <div className="sd-presenter-notes">
              <strong>Speaker notes:</strong> {currentSlide.notes || 'No notes for this slide.'}
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
