// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.
import { useMemo } from 'react'
import {
  Actions,
  AppShell,
  Button,
  Card,
  ErrorState,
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
  describeBigInt,
  parseInputNumber,
  type InputBase,
} from './engine/radix'

interface BaseState {
  input: string
  base: InputBase
}

const DEFAULT_STATE: BaseState = {
  input: '3232235777',
  base: 'dec',
}

export function App() {
  const { value: state, set: setState } = useLocalRecord<BaseState>({
    key: 'number-base.state',
    version: 1,
    defaultValue: DEFAULT_STATE,
  })

  const { copied, copy } = useClipboard({ timeoutMs: 2000 })

  const computed = useMemo(() => {
    try {
      const val = parseInputNumber(state.input, state.base)
      return { info: describeBigInt(val), error: null as string | null }
    } catch (e) {
      return { info: null, error: e instanceof Error ? e.message : 'Invalid input' }
    }
  }, [state.input, state.base])

  function exportJson() {
    if (!computed.info) return
    const payload = {
      decimal: computed.info.decimal,
      hex: computed.info.hex,
      binary: computed.info.binary,
      octal: computed.info.octal,
      base32: computed.info.base32,
      base36: computed.info.base36,
      base58: computed.info.base58,
      ipv4: computed.info.ipv4,
      signed32: computed.info.signed32,
    }
    saveBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), {
      filename: 'radix-conversion.json',
      mimeType: 'application/json;charset=utf-8',
    })
  }

  const side = (
    <Stack>
      <Rail title="Width" note="Arbitrary-precision BigInt math">
        <KpiRow>
          <Kpi value={computed.info ? `${computed.info.bitLength} b` : '—'} label="Bits" accent />
          <Kpi value={computed.info ? `${Math.ceil(computed.info.bitLength / 8)} B` : '—'} label="Bytes" />
        </KpiRow>
      </Rail>
      <Rail title="Radices">
        <Keys
          items={[
            ['Standard', 'Bin, Oct, Dec, Hex'],
            ['Compact', 'Base32, Base36, Base58'],
            ['Network', 'IPv4 ↔ 32-bit uint'],
          ]}
        />
      </Rail>
    </Stack>
  )

  return (
    <AppShell
      name="Number Base Converter"
      icon="database"
      hue="blue"
      category="Productivity"
      meta="BigInt · Hex · Bin · IPv4"
      side={side}
    >
      <Stack lg>
        <Card mono="Input" title="Value & radix">
          <FormGrid>
            <Select
              label="Input base"
              value={state.base}
              onChange={(v) => setState((p) => ({ ...p, base: v as InputBase }))}
              options={[
                { value: 'dec', label: 'Decimal (Base 10)' },
                { value: 'hex', label: 'Hexadecimal (Base 16)' },
                { value: 'bin', label: 'Binary (Base 2)' },
                { value: 'oct', label: 'Octal (Base 8)' },
                { value: 'b36', label: 'Base 36' },
                { value: 'b58', label: 'Base 58 (Bitcoin)' },
                { value: 'ipv4', label: 'IPv4 Address' },
              ]}
            />
            <TextInput
              label="Number value"
              value={state.input}
              onChange={(v) => setState((p) => ({ ...p, input: v }))}
              placeholder="3232235777"
            />
          </FormGrid>
          <Actions>
            <PrimaryButton onClick={exportJson} disabled={!computed.info}>
              Export JSON
            </PrimaryButton>
            <Button
              kind="secondary"
              onClick={() => setState({ base: 'ipv4', input: '192.168.1.1' })}
            >
              IPv4 sample
            </Button>
            <Button
              kind="secondary"
              onClick={() => setState({ base: 'hex', input: 'DEADBEEF' })}
            >
              Hex sample
            </Button>
          </Actions>
        </Card>

        {computed.error ? <ErrorState title="Parse error" detail={computed.error} /> : null}

        {computed.info ? (
          <Card mono="Converted" title="All representations">
            <List label="Converted bases">
              {[
                { label: 'Decimal (Base 10)', value: computed.info.decimal },
                { label: 'Hexadecimal (Base 16)', value: computed.info.hex },
                { label: 'Binary (Grouped)', value: computed.info.binaryGrouped },
                { label: 'Octal (Base 8)', value: computed.info.octal },
                { label: 'Base 32', value: computed.info.base32 },
                { label: 'Base 36', value: computed.info.base36 },
                { label: 'Base 58', value: computed.info.base58 },
                { label: 'IPv4 Dotted Quad', value: computed.info.ipv4 },
                { label: 'Signed 32-bit Int', value: computed.info.signed32 },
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
          </Card>
        ) : null}
      </Stack>
    </AppShell>
  )
}
