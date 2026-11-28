// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.
import { useMemo } from 'react'
import {
  Actions,
  AppShell,
  Button,
  Card,
  Cols,
  ErrorState,
  FormGrid,
  Keys,
  Kpi,
  KpiRow,
  PrimaryButton,
  Rail,
  Select,
  Stack,
  TextInput,
} from '@lacuna/ui'
import { saveBlob } from '@lacuna/file-save-open'
import { useClipboard } from '@lacuna/use-clipboard'
import { useLocalRecord } from '@lacuna/use-local-record'
import {
  generateSchemaCode,
  SAMPLE_PAYLOAD,
  type SchemaTarget,
} from './engine/codegen'

interface CodeState {
  input: string
  rootName: string
  target: SchemaTarget
}

const DEFAULT_STATE: CodeState = {
  input: SAMPLE_PAYLOAD,
  rootName: 'Order',
  target: 'ts',
}

export function App() {
  const { value: state, set: setState } = useLocalRecord<CodeState>({
    key: 'code-converter.state',
    version: 1,
    defaultValue: DEFAULT_STATE,
  })

  const { copied, copy } = useClipboard({ timeoutMs: 2000 })

  const computed = useMemo(() => {
    try {
      const { code, ext } = generateSchemaCode(state.input, state.rootName || 'Root', state.target)
      return { code, ext, error: null as string | null }
    } catch (e) {
      return { code: '', ext: 'txt', error: e instanceof Error ? e.message : 'Invalid JSON' }
    }
  }, [state])

  const filename = `${(state.rootName || 'model').toLowerCase().replace(/[^a-z0-9-]+/g, '-')}.${computed.ext}`

  const side = (
    <Stack>
      <Rail title="Generated" note={`Root: ${state.rootName || 'Root'}`}>
        <KpiRow>
          <Kpi value={String(computed.code ? computed.code.split('\n').length : 0)} label="Lines" accent />
          <Kpi value={`.${computed.ext}`} label="Ext" />
        </KpiRow>
      </Rail>
      <Rail title="Targets">
        <Keys
          items={[
            ['JS / TS', 'Interfaces, Zod, JSON Schema'],
            ['Backend', 'Go Structs, Python, GraphQL'],
          ]}
        />
      </Rail>
    </Stack>
  )

  return (
    <AppShell
      name="Code Schema Converter"
      icon="database"
      hue="blue"
      category="Productivity"
      meta="JSON → TS · Zod · Go · Py"
      side={side}
    >
      <Stack lg>
        <Card mono="Settings" title="Type generator">
          <FormGrid>
            <TextInput
              label="Root type name"
              value={state.rootName}
              onChange={(v) => setState((p) => ({ ...p, rootName: v }))}
            />
            <Select
              label="Target language"
              value={state.target}
              onChange={(v) => setState((p) => ({ ...p, target: v as SchemaTarget }))}
              options={[
                { value: 'ts', label: 'TypeScript Interfaces (.ts)' },
                { value: 'zod', label: 'Zod Schema (.zod.ts)' },
                { value: 'json-schema', label: 'JSON Schema Draft-07 (.json)' },
                { value: 'go', label: 'Go Structs (.go)' },
                { value: 'python', label: 'Python Dataclasses (.py)' },
                { value: 'graphql', label: 'GraphQL Types (.graphql)' },
              ]}
            />
          </FormGrid>
          <Actions>
            <PrimaryButton
              disabled={!computed.code}
              onClick={() =>
                saveBlob(new Blob([computed.code], { type: 'text/plain;charset=utf-8' }), {
                  filename,
                  mimeType: 'text/plain;charset=utf-8',
                })
              }
            >
              Download {filename}
            </PrimaryButton>
            <Button kind="secondary" disabled={!computed.code} onClick={() => void copy(computed.code)}>
              {copied ? 'Copied' : 'Copy code'}
            </Button>
          </Actions>
        </Card>

        {computed.error ? <ErrorState title="JSON syntax error" detail={computed.error} /> : null}

        <Cols kind="2">
          <Card mono="Source" title="Sample JSON">
            <TextInput
              label="Source JSON"
              value={state.input}
              onChange={(v) => setState((p) => ({ ...p, input: v }))}
              rows={13}
            />
          </Card>

          <Card mono="Output" title={`Generated (${state.target.toUpperCase()})`}>
            <TextInput label="Generated schema" value={computed.code} onChange={() => {}} rows={13} />
          </Card>
        </Cols>
      </Stack>
    </AppShell>
  )
}
