// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.
import { useMemo } from 'react'
import {
  Actions,
  AppShell,
  Button,
  Card,
  FormGrid,
  Keys,
  Kpi,
  KpiRow,
  PrimaryButton,
  Rail,
  Select,
  Stack,
  Table,
  TextInput,
} from '@lacuna/ui'
import { saveBlob } from '@lacuna/file-save-open'
import { useClipboard } from '@lacuna/use-clipboard'
import { useLocalRecord } from '@lacuna/use-local-record'
import {
  CATEGORIES,
  convertUnit,
  formatNum,
  type CategoryId,
} from './engine/units'

interface UnitState {
  category: CategoryId
  value: string
  from: string
  to: string
}

const DEFAULT_STATE: UnitState = {
  category: 'length',
  value: '100',
  from: 'km',
  to: 'mi',
}

export function App() {
  const { value: state, set: setState } = useLocalRecord<UnitState>({
    key: 'unit-converter.state',
    version: 1,
    defaultValue: DEFAULT_STATE,
  })

  const { copied, copy } = useClipboard({ timeoutMs: 2000 })

  const cat = useMemo(
    () => CATEGORIES.find((c) => c.id === state.category) ?? CATEGORIES[0]!,
    [state.category],
  )
  const fromUnit = cat.units.find((u) => u.id === state.from) ?? cat.units[0]!
  const toUnit = cat.units.find((u) => u.id === state.to) ?? cat.units[1] ?? cat.units[0]!

  const numeric = Number(state.value)
  const valid = state.value.trim() !== '' && Number.isFinite(numeric)

  const primaryOut = valid ? convertUnit(cat.id, numeric, fromUnit.id, toUnit.id) : NaN
  const allRows = useMemo(() => {
    if (!valid) return []
    return cat.units.map((u) => {
      const converted = convertUnit(cat.id, numeric, fromUnit.id, u.id)
      return {
        unit: u,
        formatted: formatNum(converted),
      }
    })
  }, [cat, valid, numeric, fromUnit.id])

  function onCategoryChange(nextId: CategoryId) {
    const nextCat = CATEGORIES.find((c) => c.id === nextId) ?? CATEGORIES[0]!
    setState((p) => ({
      ...p,
      category: nextId,
      from: nextCat.units[0]!.id,
      to: (nextCat.units[1] ?? nextCat.units[0])!.id,
    }))
  }

  function swap() {
    setState((p) => ({ ...p, from: p.to, to: p.from }))
  }

  function exportCsv() {
    const lines = ['unit,symbol,value', ...allRows.map((r) => `"${r.unit.label}","${r.unit.symbol}",${r.formatted}`)]
    saveBlob(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), {
      filename: `${cat.id}-conversion.csv`,
      mimeType: 'text/csv;charset=utf-8',
    })
  }

  const side = (
    <Stack>
      <Rail title="Result" note={`${cat.label} · ${cat.units.length} units`}>
        <KpiRow>
          <Kpi value={valid ? `${formatNum(primaryOut)} ${toUnit.symbol}` : '—'} label={toUnit.label} accent />
        </KpiRow>
      </Rail>
      <Rail title="Coverage">
        <Keys
          items={[
            ['12 Categories', 'SI, Imperial, IEC'],
            ['Temperature', 'Exact offset math'],
          ]}
        />
      </Rail>
    </Stack>
  )

  return (
    <AppShell
      name="Unit Converter"
      icon="analytics"
      hue="blue"
      category="Productivity"
      meta="12 categories"
      side={side}
    >
      <Stack lg>
        <Card mono="Input" title="Convert measurement">
          <FormGrid>
            <Select
              label="Category"
              value={cat.id}
              onChange={(v) => onCategoryChange(v as CategoryId)}
              options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
            />
            <TextInput
              label="Value"
              value={state.value}
              onChange={(v) => setState((p) => ({ ...p, value: v }))}
              inputMode="decimal"
              error={!valid && state.value.trim() !== '' ? 'Enter a valid number' : undefined}
            />
            <Select
              label="From unit"
              value={fromUnit.id}
              onChange={(v) => setState((p) => ({ ...p, from: v }))}
              options={cat.units.map((u) => ({ value: u.id, label: `${u.label} (${u.symbol})` }))}
            />
            <Select
              label="To unit"
              value={toUnit.id}
              onChange={(v) => setState((p) => ({ ...p, to: v }))}
              options={cat.units.map((u) => ({ value: u.id, label: `${u.label} (${u.symbol})` }))}
            />
          </FormGrid>
          <Actions>
            <PrimaryButton onClick={() => void copy(`${formatNum(primaryOut)} ${toUnit.symbol}`)} disabled={!valid}>
              {copied ? 'Copied' : 'Copy result'}
            </PrimaryButton>
            <Button kind="secondary" onClick={swap}>
              Swap units
            </Button>
            <Button kind="secondary" onClick={exportCsv} disabled={!valid}>
              Export CSV
            </Button>
          </Actions>
        </Card>

        <Card mono="Comparison" title={`All ${cat.label.toLowerCase()} equivalents`}>
          <Table
            label="Unit comparison table"
            columns={[
              { key: 'unit', label: 'Unit' },
              { key: 'symbol', label: 'Symbol' },
              { key: 'value', label: 'Equivalent', num: true },
            ]}
            rows={allRows.map((r) => ({
              hot: r.unit.id === toUnit.id,
              cells: {
                unit: r.unit.label,
                symbol: r.unit.symbol,
                value: r.formatted,
              },
            }))}
            empty="Enter a number above to compare all units."
          />
        </Card>
      </Stack>
    </AppShell>
  )
}
