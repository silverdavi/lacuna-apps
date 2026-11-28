// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
export type SlideLayout = 'title' | 'bullets' | 'two-col' | 'metrics' | 'quote' | 'code'

export interface Slide {
  id: string
  layout: SlideLayout
  kicker: string
  heading: string
  body: string
  secondary: string
  notes: string
}

export interface Deck {
  title: string
  author: string
  slides: Slide[]
}

export type DeckTemplateId = 'pitch' | 'review' | 'rfc'

export const DECK_TEMPLATES: { id: DeckTemplateId; label: string }[] = [
  { id: 'pitch', label: 'Product Pitch' },
  { id: 'review', label: 'Quarterly Review' },
  { id: 'rfc', label: 'Architecture RFC' },
]

export const LAYOUT_OPTIONS: { value: SlideLayout; label: string }[] = [
  { value: 'title', label: 'Title Cover' },
  { value: 'bullets', label: 'Bullet List' },
  { value: 'two-col', label: 'Two Columns' },
  { value: 'metrics', label: 'Key Metrics' },
  { value: 'quote', label: 'Pull Quote' },
  { value: 'code', label: 'Code Snippet' },
]

export function createDeckTemplate(id: DeckTemplateId): Deck {
  if (id === 'review') {
    return {
      title: 'Q4 Operations Review',
      author: 'Operations Team',
      slides: [
        {
          id: 'S1',
          layout: 'title',
          kicker: 'Q4 2026',
          heading: 'Operations Review',
          body: 'Reliability, delivery velocity, and next-quarter priorities.',
          secondary: 'Prepared for leadership sync',
          notes: 'Welcome everyone. Keep this overview to 15 minutes with 5 minutes for Q&A.',
        },
        {
          id: 'S2',
          layout: 'metrics',
          kicker: 'Scorecard',
          heading: 'Quarter Highlights',
          body: '99.97% | Uptime SLA\n42% | Faster builds\n18 | Shipped releases',
          secondary: 'All three reliability targets exceeded plan.',
          notes: 'Highlight the build speed improvement from workspace caching.',
        },
        {
          id: 'S3',
          layout: 'two-col',
          kicker: 'Retrospective',
          heading: 'What Worked & Next Focus',
          body: 'Automated manifest checks\nZero-network offline bundles\nShared UI kit adoption',
          secondary: 'Expand accessibility coverage\nAdd cross-app handoffs\nAutomate release notes',
          notes: 'Ask engineering leads which Q1 focus item needs staffing first.',
        },
      ],
    }
  }

  if (id === 'rfc') {
    return {
      title: 'Local-First Storage RFC',
      author: 'Platform Architecture',
      slides: [
        {
          id: 'S1',
          layout: 'title',
          kicker: 'RFC-014',
          heading: 'Local-First Record Envelope',
          body: 'Deterministic storage, explicit grants, and zero-network execution.',
          secondary: 'Status: Proposed',
          notes: 'Goal of this RFC is to standardize record envelopes across all shelf apps.',
        },
        {
          id: 'S2',
          layout: 'code',
          kicker: 'Schema',
          heading: 'Record Envelope Contract',
          body: 'interface RecordEnvelope<T> {\n  id: string\n  kind: string\n  ownerProfileId: string\n  updatedAt: string\n  payload: T\n}',
          secondary: 'Every mutation records actor, profile, and timestamp.',
          notes: 'Walk through how the host wraps payloads without app-level auth code.',
        },
        {
          id: 'S3',
          layout: 'bullets',
          kicker: 'Trade-offs',
          heading: 'Design Constraints',
          body: 'No ambient network requests from app bundles\nStrict token-only theming across light and dark\nPortable JSON and CSV export on every surface',
          secondary: '',
          notes: 'Open the floor for feedback on migration timing.',
        },
      ],
    }
  }

  return {
    title: 'Lacuna Workspace Pitch',
    author: 'Product Studio',
    slides: [
      {
        id: 'S1',
        layout: 'title',
        kicker: 'PRODUCT OVERVIEW',
        heading: 'One Workspace, Shared Craft',
        body: 'Offline-first productivity apps built on one identity and one visual system.',
        secondary: 'November 2026',
        notes: 'Introduce the core thesis: stop rebuilding auth, chrome, and storage for every tool.',
      },
      {
        id: 'S2',
        layout: 'bullets',
        kicker: 'THE PROBLEM',
        heading: 'Why Modern Tools Feel Fragmented',
        body: 'Every utility invents its own account, login wall, and billing tier\nData is trapped in silos with brittle copy-paste workflows\nBloat and network latency slow down simple daily work',
        secondary: '',
        notes: 'Emphasize speed and local ownership.',
      },
      {
        id: 'S3',
        layout: 'metrics',
        kicker: 'TRACTION',
        heading: 'Built for Daily Drivers',
        body: '85+ | Offline apps\n0 | Tracking scripts\n100% | Keyboard accessible',
        secondary: 'Every app passes automated Axe and theme-matrix checks.',
        notes: 'Point out that every app works identically in light, dark, and 3XL type scale.',
      },
      {
        id: 'S4',
        layout: 'quote',
        kicker: 'PRINCIPLE',
        heading: 'Tools should respect your attention and stay on your desk.',
        body: 'Lacuna Design Charter',
        secondary: '',
        notes: 'Pause for 3 seconds here before closing.',
      },
    ],
  }
}

export function deckToMarkdown(deck: Deck): string {
  const parts = deck.slides.map((s, idx) => {
    const lines = [
      `<!-- slide ${idx + 1}: ${s.layout} -->`,
      s.kicker ? `##### ${s.kicker}` : '',
      `# ${s.heading}`,
      '',
      s.body,
      s.secondary ? `\n${s.secondary}` : '',
      s.notes ? `\n> Notes: ${s.notes}` : '',
    ].filter((l) => l !== '')
    return lines.join('\n')
  })
  return parts.join('\n\n---\n\n')
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function deckToStandaloneHtml(deck: Deck): string {
  const sections = deck.slides
    .map((s, i) => {
      const lines = s.body
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
      let bodyHtml = ''
      if (s.layout === 'bullets') {
        bodyHtml = `<ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>`
      } else if (s.layout === 'code') {
        bodyHtml = `<pre><code>${escapeHtml(s.body)}</code></pre>`
      } else if (s.layout === 'quote') {
        bodyHtml = `<blockquote>${escapeHtml(s.heading)}</blockquote><p class="sub">— ${escapeHtml(s.body)}</p>`
      } else if (s.layout === 'metrics') {
        bodyHtml = `<div class="kpis">${lines
          .map((l) => {
            const [val, lbl] = l.split('|').map((x) => x.trim())
            return `<div class="kpi"><div class="v">${escapeHtml(val ?? '')}</div><div class="l">${escapeHtml(lbl ?? '')}</div></div>`
          })
          .join('')}</div>`
      } else if (s.layout === 'two-col') {
        const right = s.secondary
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
        bodyHtml = `<div class="cols"><ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul><ul>${right.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul></div>`
      } else {
        bodyHtml = `<p class="lead">${escapeHtml(s.body)}</p>${s.secondary ? `<p class="sub">${escapeHtml(s.secondary)}</p>` : ''}`
      }
      const titleHtml = s.layout === 'quote' ? '' : `<h1>${escapeHtml(s.heading)}</h1>`
      return `<section class="slide${i === 0 ? ' active' : ''}" data-index="${i}"><div class="kicker">${escapeHtml(s.kicker)}</div>${titleHtml}${bodyHtml}<div class="foot">${i + 1} / ${deck.slides.length}</div></section>`
    })
    .join('\n')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(deck.title)}</title>
<style>
  body { margin: 0; font-family: Georgia, serif; background: linen; color: black; }
  .slide { display: none; min-height: 100vh; box-sizing: border-box; padding: 8vh 10vw; flex-direction: column; justify-content: center; }
  .slide.active { display: flex; }
  .kicker { font-family: monospace; text-transform: uppercase; letter-spacing: 0.1em; color: firebrick; margin-bottom: 1rem; }
  h1 { font-size: 3rem; margin: 0 0 1.5rem 0; }
  .lead, li { font-size: 1.4rem; line-height: 1.5; }
  .sub { font-size: 1.1rem; opacity: 0.7; }
  blockquote { font-size: 2.2rem; border-left: 0.25rem solid firebrick; padding-left: 1.5rem; margin: 0 0 1rem 0; }
  pre { font-family: monospace; font-size: 1.1rem; padding: 1.5rem; border: 0.06rem solid gray; background: white; overflow: auto; }
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
  .kpi { border: 0.06rem solid gray; padding: 1.5rem; background: white; }
  .kpi .v { font-size: 2.5rem; color: firebrick; }
  .kpi .l { font-family: monospace; margin-top: 0.5rem; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }
  .foot { position: fixed; bottom: 1.5rem; right: 2rem; font-family: monospace; opacity: 0.6; }
</style>
</head>
<body>
${sections}
<script>
  let cur = 0;
  const slides = Array.from(document.querySelectorAll('.slide'));
  function show(i) {
    cur = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, idx) => s.classList.toggle('active', idx === cur));
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });
</script>
</body>
</html>`
}
