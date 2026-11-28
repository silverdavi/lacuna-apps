// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.
import { useMemo } from 'react'
import {
  Actions,
  AppShell,
  Button,
  Card,
  Cols,
  FormGrid,
  Keys,
  Kpi,
  KpiRow,
  List,
  PrimaryButton,
  Rail,
  Row,
  Select,
  Stack,
  TextInput,
} from '@lacuna/ui'
import { saveBlob } from '@lacuna/file-save-open'
import { useClipboard } from '@lacuna/use-clipboard'
import { useLocalRecord } from '@lacuna/use-local-record'
import {
  convertCssUnits,
  cssToReactStyle,
  minifyCss,
  SAMPLE_CSS,
  type CssUnit,
} from './engine/css'

interface CssState {
  amount: string
  unit: CssUnit
  rootSize: string
  vpWidth: string
  vpHeight: string
  cssInput: string
  styleTarget: 'react' | 'minify'
}

const DEFAULT_STATE: CssState = {
  amount: '24',
  unit: 'px',
  rootSize: '16',
  vpWidth: '1440',
  vpHeight: '900',
  cssInput: SAMPLE_CSS,
  styleTarget: 'react',
}

export function App() {
  const { value: state, set: setState } = useLocalRecord<CssState>({
    key: 'css-converter.state',
    version: 1,
    defaultValue: DEFAULT_STATE,
  })

  const { copied, copy } = useClipboard({ timeoutMs: 2000 })

  const numVal = Number(state.amount)
  const valid = state.amount.trim() !== '' && Number.isFinite(numVal)
  const units = useMemo(
    () =>
      valid
        ? convertCssUnits(
            numVal,
            state.unit,
            Number(state.rootSize) || 16,
            Number(state.vpWidth) || 1440,
            Number(state.vpHeight) || 900,
          )
        : null,
    [valid, numVal, state.unit, state.rootSize, state.vpWidth, state.vpHeight],
  )

  const styleOut = useMemo(
    () => (state.styleTarget === 'react' ? cssToReactStyle(state.cssInput) : minifyCss(state.cssInput)),
    [state.cssInput, state.styleTarget],
  )

  const side = (
    <Stack>
      <Rail title="Scale" note={`Root: ${state.rootSize} · Viewport: ${state.vpWidth}×${state.vpHeight}`}>
        <KpiRow>
          <Kpi value={units ? units.rem : '—'} label="REM" accent />
          <Kpi value={units ? units.vw : '—'} label="VW" />
        </KpiRow>
      </Rail>
      <Rail title="Tools">
        <Keys
          items={[
            ['Units', 'Pixels, REM, EM, PT, VW, VH'],
            ['Styles', 'CSS → React JSON or Minified'],
          ]}
        />
      </Rail>
    </Stack>
  )

  return (
    <AppShell
      name="CSS Unit Converter"
      icon="design"
      hue="blue"
      category="Productivity"
      meta="Units & React Styles"
      side={side}
    >
      <Stack lg>
        <Card mono="Units" title="Responsive unit converter">
          <FormGrid>
            <TextInput
              label="Value"
              value={state.amount}
              onChange={(v) => setState((p) => ({ ...p, amount: v }))}
              inputMode="decimal"
            />
            <Select
              label="Source unit"
              value={state.unit}
              onChange={(v) => setState((p) => ({ ...p, unit: v as CssUnit }))}
              options={[
                { value: 'px', label: 'Pixels' },
                { value: 'rem', label: 'REM' },
                { value: 'em', label: 'EM' },
                { value: 'pt', label: 'Points (pt)' },
                { value: 'vw', label: 'Viewport Width (vw)' },
                { value: 'vh', label: 'Viewport Height (vh)' },
                { value: 'pct', label: 'Percent (%)' },
              ]}
            />
            <TextInput
              label="Root font size"
              value={state.rootSize}
              onChange={(v) => setState((p) => ({ ...p, rootSize: v }))}
              inputMode="decimal"
            />
            <TextInput
              label="Viewport width"
              value={state.vpWidth}
              onChange={(v) => setState((p) => ({ ...p, vpWidth: v }))}
              inputMode="numeric"
            />
          </FormGrid>
          {units ? (
            <div style={{ marginTop: 'calc(12px * var(--sf))' }}>
              <List label="Converted CSS units">
                {[
                  { label: 'Pixels', value: units.px },
                  { label: 'Root EM (rem)', value: units.rem },
                  { label: 'Relative EM (em)', value: units.em },
                  { label: 'Points (pt)', value: units.pt },
                  { label: 'Viewport Width (vw)', value: units.vw },
                  { label: 'Viewport Height (vh)', value: units.vh },
                  { label: 'Percent (%)', value: units.pct },
                ].map((item) => (
                  <Row
                    key={item.label}
                    title={item.value}
                    meta={item.label}
                    action={
                      <Button kind="ghost" onClick={() => void copy(item.value)}>
                        {copied ? 'Copied' : 'Copy'}
                      </Button>
                    }
                  />
                ))}
              </List>
            </div>
          ) : null}
        </Card>

        <Card mono="Declarations" title="CSS to React style or minified CSS">
          <FormGrid>
            <Select
              label="Style output"
              value={state.styleTarget}
              onChange={(v) => setState((p) => ({ ...p, styleTarget: v as 'react' | 'minify' }))}
              options={[
                { value: 'react', label: 'React Style JSON (.json)' },
                { value: 'minify', label: 'Minified CSS (.css)' },
              ]}
            />
          </FormGrid>
          <Actions>
            <PrimaryButton
              onClick={() => {
                const ext = state.styleTarget === 'react' ? 'json' : 'css'
                saveBlob(new Blob([styleOut], { type: 'text/plain;charset=utf-8' }), {
                  filename: `styles.${ext}`,
                  mimeType: 'text/plain;charset=utf-8',
                })
              }}
            >
              Download styles.{state.styleTarget === 'react' ? 'json' : 'css'}
            </PrimaryButton>
            <Button kind="secondary" onClick={() => void copy(styleOut)}>
              {copied ? 'Copied' : 'Copy output'}
            </Button>
          </Actions>
          <div style={{ marginTop: 'calc(12px * var(--sf))' }}>
            <Cols kind="2">
              <TextInput
                label="CSS declarations"
                value={state.cssInput}
                onChange={(v) => setState((p) => ({ ...p, cssInput: v }))}
                rows={8}
              />
              <TextInput
                label="Converted styles"
                value={styleOut}
                onChange={() => {}}
                rows={8}
              />
            </Cols>
          </div>
        </Card>
      </Stack>
    </AppShell>
  )
}
