// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna.
import type { Slide } from './model'

interface SlideViewProps {
  slide: Slide
  index: number
  total: number
  presenting?: boolean
}

export function SlideView({ slide, index, total, presenting }: SlideViewProps) {
  const lines = slide.body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const rightLines = slide.secondary
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  return (
    <article
      className={`sd-stage layout-${slide.layout}${presenting ? ' presenting' : ''}`}
      aria-label={`Slide ${index + 1} of ${total}: ${slide.heading}`}
    >
      <div className="sd-stage-inner">
        {slide.kicker && <div className="sd-kicker">{slide.kicker}</div>}

        {slide.layout === 'quote' ? (
          <blockquote className="sd-quote">“{slide.heading}”</blockquote>
        ) : (
          <h2 className="sd-heading">{slide.heading || 'Untitled slide'}</h2>
        )}

        {slide.layout === 'title' && (
          <>
            {slide.body && <p className="sd-lead">{slide.body}</p>}
            {slide.secondary && <p className="sd-meta-line">{slide.secondary}</p>}
          </>
        )}

        {slide.layout === 'bullets' && (
          <ul className="sd-bullets">
            {lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        )}

        {slide.layout === 'two-col' && (
          <div className="sd-two-col">
            <ul className="sd-bullets">
              {lines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
            <ul className="sd-bullets">
              {rightLines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        {slide.layout === 'metrics' && (
          <>
            <div className="sd-metrics-grid">
              {lines.map((line, i) => {
                const [val, label] = line.split('|').map((x) => x.trim())
                return (
                  <div key={i} className="sd-metric-box">
                    <div className="sd-metric-val">{val || '—'}</div>
                    <div className="sd-metric-lbl">{label || ''}</div>
                  </div>
                )
              })}
            </div>
            {slide.secondary && <p className="sd-meta-line">{slide.secondary}</p>}
          </>
        )}

        {slide.layout === 'quote' && slide.body && (
          <p className="sd-meta-line">— {slide.body}</p>
        )}

        {slide.layout === 'code' && (
          <>
            <pre className="sd-code-block">
              <code>{slide.body}</code>
            </pre>
            {slide.secondary && <p className="sd-meta-line">{slide.secondary}</p>}
          </>
        )}
      </div>

      <div className="sd-stage-foot">
        <span>{index + 1} / {total}</span>
      </div>
    </article>
  )
}
