// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.

export type PhotoTarget = 'jpeg' | 'png' | 'webp'

export interface PhotoInspection {
  container: 'HEIC' | 'HEIF' | 'AVIF' | 'JPEG' | 'PNG' | 'WebP' | 'Unknown'
  majorBrand: string | null
  exifTags: Array<{ tag: string; value: string }>
  hasExif: boolean
  bytes: number
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let s = ''
  for (let i = 0; i < len && start + i < bytes.length; i++) {
    const ch = bytes[start + i]!
    if (ch === 0) break
    if (ch >= 32 && ch <= 126) s += String.fromCharCode(ch)
  }
  return s.trim()
}

const EXIF_TAG_NAMES: Record<number, string> = {
  0x010f: 'Camera Make',
  0x0110: 'Camera Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'Date/Time',
  0x013b: 'Artist',
}

function parseExifBlock(bytes: Uint8Array, tiffStart: number): Array<{ tag: string; value: string }> {
  if (tiffStart + 8 > bytes.length) return []
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const le = bytes[tiffStart] === 0x49 && bytes[tiffStart + 1] === 0x49
  const be = bytes[tiffStart] === 0x4d && bytes[tiffStart + 1] === 0x4d
  if (!le && !be) return []

  const ifdOffset = view.getUint32(tiffStart + 4, le)
  const dirStart = tiffStart + ifdOffset
  if (dirStart + 2 > bytes.length) return []

  const count = view.getUint16(dirStart, le)
  const out: Array<{ tag: string; value: string }> = []
  for (let i = 0; i < count && i < 64; i++) {
    const entry = dirStart + 2 + i * 12
    if (entry + 12 > bytes.length) break
    const tagId = view.getUint16(entry, le)
    const type = view.getUint16(entry + 2, le)
    const num = view.getUint32(entry + 4, le)
    const label = EXIF_TAG_NAMES[tagId]
    if (!label) continue

    if (type === 2 && num > 0 && num < 128) {
      const valOff = num <= 4 ? entry + 8 : tiffStart + view.getUint32(entry + 8, le)
      const val = readAscii(bytes, valOff, num)
      if (val) out.push({ tag: label, value: val })
    } else if (type === 3 && num === 1) {
      const val = view.getUint16(entry + 8, le)
      out.push({ tag: label, value: String(val) })
    }
  }
  return out
}

export function inspectPhotoBytes(bytes: Uint8Array): PhotoInspection {
  let container: PhotoInspection['container'] = 'Unknown'
  let majorBrand: string | null = null
  let exifTags: Array<{ tag: string; value: string }> = []

  // ISO BMFF (HEIC / HEIF / AVIF): bytes 4..7 == 'ftyp'
  if (bytes.length >= 12 && readAscii(bytes, 4, 4) === 'ftyp') {
    majorBrand = readAscii(bytes, 8, 4)
    if (majorBrand === 'heic' || majorBrand === 'heix' || majorBrand === 'hevc') container = 'HEIC'
    else if (majorBrand === 'mif1' || majorBrand === 'msf1') container = 'HEIF'
    else if (majorBrand === 'avif' || majorBrand === 'avis') container = 'AVIF'
  } else if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    container = 'JPEG'
    // Scan APP1 EXIF marker
    let pos = 2
    while (pos + 4 < bytes.length) {
      if (bytes[pos] !== 0xff) break
      const marker = bytes[pos + 1]!
      if (marker === 0xda || marker === 0xd9) break
      const segLen = ((bytes[pos + 2]! << 8) | bytes[pos + 3]!)
      if (marker === 0xe1 && readAscii(bytes, pos + 4, 4) === 'Exif') {
        exifTags = parseExifBlock(bytes, pos + 10)
        break
      }
      pos += 2 + Math.max(2, segLen)
    }
  } else if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    container = 'PNG'
  } else if (bytes.length >= 12 && readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 4) === 'WEBP') {
    container = 'WebP'
  }

  return {
    container,
    majorBrand,
    exifTags,
    hasExif: exifTags.length > 0,
    bytes: bytes.length,
  }
}

function buildExifApp1(tags: Array<{ id: number; text: string }>): Uint8Array {
  const enc = new TextEncoder()
  const count = tags.length
  const ifdSize = 2 + count * 12 + 4
  const dataStart = 8 + ifdSize
  const payloads = tags.map((t) => enc.encode(t.text + '\0'))
  const totalTiff = dataStart + payloads.reduce((s, p) => s + p.length, 0)
  const totalSeg = 2 + 2 + 6 + totalTiff
  const buf = new Uint8Array(totalSeg)
  const view = new DataView(buf.buffer)

  buf[0] = 0xff
  buf[1] = 0xe1
  view.setUint16(2, totalSeg - 2, false)
  buf.set(enc.encode('Exif\0\0'), 4)

  const tiff = 10
  buf[tiff] = 0x49
  buf[tiff + 1] = 0x49
  view.setUint16(tiff + 2, 42, true)
  view.setUint32(tiff + 4, 8, true)
  view.setUint16(tiff + 8, count, true)

  let dataOff = dataStart
  tags.forEach((t, idx) => {
    const entry = tiff + 10 + idx * 12
    const bytes = payloads[idx]!
    view.setUint16(entry, t.id, true)
    view.setUint16(entry + 2, 2, true)
    view.setUint32(entry + 4, bytes.length, true)
    if (bytes.length <= 4) {
      buf.set(bytes, entry + 8)
    } else {
      view.setUint32(entry + 8, dataOff, true)
      buf.set(bytes, tiff + dataOff)
      dataOff += bytes.length
    }
  })
  return buf
}

export async function createSampleExifPhoto(): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = 400
  canvas.height = 280
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'rgb(245, 241, 232)'
  ctx.fillRect(0, 0, 400, 280)
  ctx.fillStyle = 'rgb(34, 87, 166)'
  ctx.fillRect(28, 28, 344, 150)
  ctx.fillStyle = 'rgb(250, 249, 245)'
  ctx.font = 'bold 16pt sans-serif'
  ctx.fillText('SAMPLE CAMERA PHOTO', 56, 110)
  ctx.fillStyle = 'rgb(28, 28, 30)'
  ctx.font = '11pt monospace'
  ctx.fillText('EXIF APP1 EMBEDDED · 400x280', 28, 224)

  const jpgBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('JPEG encode failed'))), 'image/jpeg', 0.9)
  })
  const rawJpg = new Uint8Array(await jpgBlob.arrayBuffer())
  const exif = buildExifApp1([
    { id: 0x010f, text: 'Apple' },
    { id: 0x0110, text: 'iPhone 16 Pro' },
    { id: 0x0131, text: 'iOS 19.1' },
    { id: 0x0132, text: '2026:11:28 14:30:00' },
  ])

  const combined = new Uint8Array(rawJpg.length + exif.length)
  combined.set(rawJpg.subarray(0, 2), 0)
  combined.set(exif, 2)
  combined.set(rawJpg.subarray(2), 2 + exif.length)
  return new File([combined as BlobPart], 'IMG_4021-sample.jpg', { type: 'image/jpeg' })
}

export async function convertPhotoClean(
  file: File,
  target: PhotoTarget,
  quality: number,
): Promise<{ blob: Blob; filename: string; mime: string; width: number; height: number }> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () =>
        reject(
          new Error(
            'This browser cannot natively decode this HEIC codec stream. Safari/macOS decodes HEIC natively; try PNG/JPEG/WebP/AVIF or re-export from Photos.',
          ),
        )
      el.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, img.naturalWidth || 1)
    canvas.height = Math.max(1, img.naturalHeight || 1)
    const ctx = canvas.getContext('2d')!
    if (target === 'jpeg') {
      ctx.fillStyle = 'rgb(255, 255, 255)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(img, 0, 0)

    const mime = target === 'jpeg' ? 'image/jpeg' : target === 'png' ? 'image/png' : 'image/webp'
    const ext = target === 'jpeg' ? 'jpg' : target
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(`Encode to ${mime} failed`))), mime, quality)
    })
    const base = file.name.replace(/\.[^.]+$/, '') || 'photo'
    return { blob, filename: `${base}-clean.${ext}`, mime, width: canvas.width, height: canvas.height }
  } finally {
    URL.revokeObjectURL(url)
  }
}
