// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.
import { useRef, useState } from 'react'
import {
  Actions,
  AppShell,
  Button,
  Card,
  EmptyState,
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
  Tag,
} from '@lacuna/ui'
import { saveBlob } from '@lacuna/file-save-open'
import { useLocalRecord } from '@lacuna/use-local-record'
import {
  convertPhotoClean,
  createSampleExifPhoto,
  inspectPhotoBytes,
  type PhotoInspection,
  type PhotoTarget,
} from './engine/heic'

interface HeicPrefs {
  target: PhotoTarget
  quality: string
}

const DEFAULT_PREFS: HeicPrefs = {
  target: 'jpeg',
  quality: '90',
}

export function App() {
  const { value: prefs, set: setPrefs } = useLocalRecord<HeicPrefs>({
    key: 'heic-converter.state',
    version: 1,
    defaultValue: DEFAULT_PREFS,
  })

  const [file, setFile] = useState<File | null>(null)
  const [info, setInfo] = useState<PhotoInspection | null>(null)
  const [output, setOutput] = useState<{ blob: Blob; filename: string; mime: string; width: number; height: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  async function onLoadFile(f: File) {
    setError(null)
    setOutput(null)
    const bytes = new Uint8Array(await f.arrayBuffer())
    setFile(f)
    setInfo(inspectPhotoBytes(bytes))
  }

  async function onLoadSample() {
    const sample = await createSampleExifPhoto()
    await onLoadFile(sample)
  }

  async function convert() {
    if (!file || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await convertPhotoClean(file, prefs.target, Number(prefs.quality) / 100)
      setOutput(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Photo conversion failed')
    } finally {
      setBusy(false)
    }
  }

  const side = (
    <Stack>
      <Rail title="Photo Header" note={file ? file.name : 'No photo loaded'}>
        <KpiRow>
          <Kpi value={info ? info.container : '—'} label="Container" accent />
          <Kpi value={info ? String(info.exifTags.length) : '0'} label="EXIF tags" />
          <Kpi value={output ? `${(output.blob.size / 1024).toFixed(1)} KB` : '—'} label="Clean out" />
        </KpiRow>
      </Rail>
      <Rail title="Privacy">
        <Keys
          items={[
            ['Canvas re-encode', 'Strips EXIF & GPS tags'],
            ['Formats', 'HEIC, AVIF, JPEG, PNG, WebP'],
          ]}
        />
      </Rail>
    </Stack>
  )

  return (
    <AppShell
      name="HEIC Converter"
      icon="paint"
      hue="blue"
      category="Productivity"
      meta="HEIC · EXIF Stripper"
      side={side}
    >
      <Stack lg>
        <input
          ref={fileRef}
          type="file"
          accept=".heic,.heif,.avif,.jpg,.jpeg,.png,.webp,image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void onLoadFile(f)
            e.target.value = ''
          }}
        />

        {error ? <ErrorState title="Conversion error" detail={error} /> : null}

        <Card mono="Input" title="Photo & EXIF inspection">
          <Actions>
            <Button kind="secondary" onClick={() => fileRef.current?.click()}>
              Open photo
            </Button>
            <Button kind="secondary" onClick={() => void onLoadSample()}>
              Load sample EXIF photo
            </Button>
          </Actions>

          <div style={{ marginTop: 'calc(12px * var(--sf))' }}>
            {!info ? (
              <EmptyState
                mono="Empty"
                title="No photo loaded"
                detail="Open a HEIC, AVIF, JPEG, or PNG photo or load a sample EXIF photo to inspect and clean."
                actionLabel="Load sample EXIF photo"
                onAction={() => void onLoadSample()}
              />
            ) : (
              <List label="Detected metadata">
                <Row
                  title={file?.name ?? 'Photo'}
                  meta={`${info.container}${info.majorBrand ? ` (${info.majorBrand})` : ''} · ${(info.bytes / 1024).toFixed(1)} KB`}
                  value={<Tag accent={info.hasExif}>{info.hasExif ? 'EXIF Found' : 'Clean'}</Tag>}
                />
                {info.exifTags.map((t) => (
                  <Row key={t.tag} title={t.value} meta={t.tag} value={<Tag>EXIF</Tag>} />
                ))}
              </List>
            )}
          </div>
        </Card>

        <Card mono="Convert" title="Clean export (EXIF stripped)">
          <FormGrid>
            <Select
              label="Output format"
              value={prefs.target}
              onChange={(v) => setPrefs((p) => ({ ...p, target: v as PhotoTarget }))}
              options={[
                { value: 'jpeg', label: 'JPEG (.jpg)' },
                { value: 'png', label: 'PNG (.png)' },
                { value: 'webp', label: 'WebP (.webp)' },
              ]}
            />
            <Select
              label="Quality"
              value={prefs.quality}
              onChange={(v) => setPrefs((p) => ({ ...p, quality: v }))}
              options={[
                { value: '95', label: '95% (High)' },
                { value: '90', label: '90% (Recommended)' },
                { value: '80', label: '80% (Compact)' },
                { value: '65', label: '65% (Web)' },
              ]}
            />
          </FormGrid>
          <Actions>
            <PrimaryButton onClick={() => void convert()} disabled={!file || busy}>
              {busy ? 'Converting…' : 'Strip EXIF & convert'}
            </PrimaryButton>
            <Button
              kind="secondary"
              disabled={!output}
              onClick={() => {
                if (output) saveBlob(output.blob, { filename: output.filename, mimeType: output.mime })
              }}
            >
              Download {output?.filename ?? 'clean photo'}
            </Button>
          </Actions>
        </Card>
      </Stack>
    </AppShell>
  )
}
