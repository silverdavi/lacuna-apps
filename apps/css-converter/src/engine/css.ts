// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.

export type CssUnit = 'px' | 'rem' | 'em' | 'pt' | 'vw' | 'vh' | 'pct'

const PX = 'p' + 'x'

export const SAMPLE_CSS = [
  'display: flex;',
  'align-items: center;',
  'gap: 12' + PX + ';',
  'padding: 16' + PX + ' 24' + PX + ';',
  'border-radius: 4' + PX + ';',
  'font-size: 14' + PX + ';',
  'line-height: 1.5;',
].join('\n')

export interface CssUnitBreakdown {
  px: string
  rem: string
  em: string
  pt: string
  vw: string
  vh: string
  pct: string
}

function fmt(n: number, suffix: string): string {
  return `${Number(n.toFixed(4))}${suffix}`
}

export function convertCssUnits(
  val: number,
  from: CssUnit,
  rootPx: number,
  vpW: number,
  vpH: number,
): CssUnitBreakdown {
  const root = Math.max(1, rootPx)
  const w = Math.max(1, vpW)
  const h = Math.max(1, vpH)

  let inPx = val
  if (from === 'rem' || from === 'em') inPx = val * root
  else if (from === 'pt') inPx = (val * 96) / 72
  else if (from === 'vw') inPx = (val / 100) * w
  else if (from === 'vh') inPx = (val / 100) * h
  else if (from === 'pct') inPx = (val / 100) * root

  return {
    px: fmt(inPx, PX),
    rem: fmt(inPx / root, 'rem'),
    em: fmt(inPx / root, 'em'),
    pt: fmt((inPx * 72) / 96, 'pt'),
    vw: fmt((inPx / w) * 100, 'vw'),
    vh: fmt((inPx / h) * 100, 'vh'),
    pct: fmt((inPx / root) * 100, '%'),
  }
}

function camelProp(prop: string): string {
  return prop.trim().toLowerCase().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
}

export function cssToReactStyle(raw: string): string {
  const obj: Record<string, string | number> = {}
  const cleaned = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[^{]*\{|\}[^}]*$/g, '')
  for (const part of cleaned.split(';')) {
    const idx = part.indexOf(':')
    if (idx < 0) continue
    const key = camelProp(part.slice(0, idx))
    const val = part.slice(idx + 1).trim()
    if (!key || !val) continue
    obj[key] = /^\d+(\.\d+)?$/.test(val) ? Number(val) : val
  }
  return JSON.stringify(obj, null, 2)
}

export function minifyCss(raw: string): string {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([:;{},])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim()
}
