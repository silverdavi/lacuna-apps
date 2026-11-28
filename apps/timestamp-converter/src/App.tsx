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
  Stack,
  TextInput,
} from '@lacuna/ui'
import { saveBlob } from '@lacuna/file-save-open'
import { useClipboard } from '@lacuna/use-clipboard'
import { useLocalRecord } from '@lacuna/use-local-record'
import { describeTimestamp } from './engine/time'

interface TimeState {
  input: string
}

const DEFAULT_STATE: TimeState = {
  input: '1700000000',
}

export function App() {
  const { value: state, set: setState } = useLocalRecord<TimeState>({
    key: 'timestamp-converter.state',
    version: 1,
    defaultValue: DEFAULT_STATE,
  })

  const { copied, copy } = useClipboard({ timeoutMs: 2000 })

  const computed = useMemo(() => {
    try {
      return { info: describeTimestamp(state.input), error: null as string | null }
    } catch (e) {
      return { info: null, error: e instanceof Error ? e.message : 'Invalid timestamp' }
    }
  }, [state.input])

  function exportJson() {
    if (!computed.info) return
    const payload = {
      epochSeconds: computed.info.epochSec,
      epochMilliseconds: computed.info.epochMs,
      isoUtc: computed.info.isoUtc,
      rfc2822: computed.info.rfc2822,
      isoWeek: computed.info.isoWeek,
      dayOfYear: computed.info.dayOfYear,
      zones: computed.info.zones,
    }
    saveBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), {
      filename: 'timestamp.json',
      mimeType: 'application/json;charset=utf-8',
    })
  }

  const side = (
    <Stack>
      <Rail title="Calendar" note={computed.info ? `Detected: ${computed.info.detectedUnit}` : 'Enter a timestamp'}>
        <KpiRow>
          <Kpi value={computed.info ? `W${computed.info.isoWeek}` : '—'} label="ISO Week" accent />
          <Kpi value={computed.info ? String(computed.info.dayOfYear) : '—'} label="Day of year" />
        </KpiRow>
      </Rail>
      <Rail title="Auto-detect">
        <Keys
          items={[
            ['Epoch', 's, ms, µs, ns'],
            ['Strings', 'ISO 8601 & RFC 2822'],
          ]}
        />
      </Rail>
    </Stack>
  )

  return (
    <AppShell
      name="Timestamp Converter"
      icon="timesheets"
      hue="blue"
      category="Productivity"
      meta="Epoch · ISO 8601 · Zones"
      side={side}
    >
      <Stack lg>
        <Card mono="Input" title="Epoch or date string">
          <FormGrid>
            <TextInput
              label="Timestamp or date"
              value={state.input}
              onChange={(v) => setState({ input: v })}
              placeholder="1700000000 or 2026-11-28T12:00:00Z"
            />
          </FormGrid>
          <Actions>
            <PrimaryButton onClick={() => setState({ input: String(Math.floor(Date.now() / 1000)) })}>
              Set to Now
            </PrimaryButton>
            <Button kind="secondary" onClick={exportJson} disabled={!computed.info}>
              Export JSON
            </Button>
            <Button
              kind="ghost"
              onClick={() => setState({ input: '2026-01-01T00:00:00Z' })}
            >
              ISO sample
            </Button>
          </Actions>
        </Card>

        {computed.error ? <ErrorState title="Parse error" detail={computed.error} /> : null}

        {computed.info ? (
          <>
            <Card mono="Standard" title="Machine formats">
              <List label="Standard timestamp formats">
                {[
                  { label: 'ISO 8601 (UTC)', value: computed.info.isoUtc },
                  { label: 'RFC 2822 / HTTP', value: computed.info.rfc2822 },
                  { label: 'Unix Seconds', value: String(computed.info.epochSec) },
                  { label: 'Unix Milliseconds', value: String(computed.info.epochMs) },
                  { label: 'Unix Microseconds', value: computed.info.epochUs },
                  { label: 'Unix Nanoseconds', value: computed.info.epochNs },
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

            <Card mono="Zones" title="World time zones">
              <List label="World time zones">
                {computed.info.zones.map((z) => (
                  <Row key={z.zone} title={z.formatted} meta={`${z.label} (${z.zone})`} />
                ))}
              </List>
            </Card>
          </>
        ) : null}
      </Stack>
    </AppShell>
  )
}
