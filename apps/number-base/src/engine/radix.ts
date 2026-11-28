// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.

export type InputBase = 'dec' | 'hex' | 'bin' | 'oct' | 'b36' | 'b58' | 'ipv4'

const BASE58_ALPHA = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

export interface RadixBreakdown {
  value: bigint
  bitLength: number
  decimal: string
  hex: string
  binary: string
  binaryGrouped: string
  octal: string
  base32: string
  base36: string
  base58: string
  ipv4: string
  signed32: string
}

function encodeBase58(val: bigint): string {
  if (val < 0n) return '-' + encodeBase58(-val)
  if (val === 0n) return '1'
  let n = val
  let out = ''
  while (n > 0n) {
    out = BASE58_ALPHA[Number(n % 58n)]! + out
    n /= 58n
  }
  return out
}

function parseBase58(raw: string): bigint {
  const clean = raw.trim()
  if (!clean) throw new Error('Enter a Base58 value')
  let acc = 0n
  for (const ch of clean) {
    const idx = BASE58_ALPHA.indexOf(ch)
    if (idx < 0) throw new Error(`Invalid Base58 character: "${ch}"`)
    acc = acc * 58n + BigInt(idx)
  }
  return acc
}

function parseStdRadix(raw: string, base: number): bigint {
  const clean = raw.trim().replace(/[\s_]/g, '').replace(/^0[xXbBoO]/, '')
  if (!clean) throw new Error('Enter a number')
  const neg = clean.startsWith('-')
  const digits = neg ? clean.slice(1) : clean
  if (!digits) throw new Error('Missing digits')

  let acc = 0n
  const b = BigInt(base)
  for (const ch of digits.toLowerCase()) {
    const code = ch.charCodeAt(0)
    const val = code >= 48 && code <= 57 ? code - 48 : code >= 97 && code <= 122 ? code - 87 : -1
    if (val < 0 || val >= base) throw new Error(`Digit "${ch}" is out of range for base ${base}`)
    acc = acc * b + BigInt(val)
  }
  return neg ? -acc : acc
}

export function parseInputNumber(raw: string, base: InputBase): bigint {
  const s = raw.trim()
  if (base === 'dec') return parseStdRadix(s, 10)
  if (base === 'hex') return parseStdRadix(s, 16)
  if (base === 'bin') return parseStdRadix(s, 2)
  if (base === 'oct') return parseStdRadix(s, 8)
  if (base === 'b36') return parseStdRadix(s, 36)
  if (base === 'b58') return parseBase58(s)

  // IPv4 dotted quad
  const parts = s.split('.').map((p) => Number(p))
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    throw new Error('Enter a valid IPv4 address like 192.168.1.1')
  }
  return (BigInt(parts[0]!) << 24n) | (BigInt(parts[1]!) << 16n) | (BigInt(parts[2]!) << 8n) | BigInt(parts[3]!)
}

export function describeBigInt(val: bigint): RadixBreakdown {
  const abs = val < 0n ? -val : val
  const binRaw = abs.toString(2)
  const paddedLen = Math.max(4, Math.ceil(binRaw.length / 4) * 4)
  const grouped = binRaw.padStart(paddedLen, '0').replace(/(.{4})/g, '$1 ').trim()
  const sign = val < 0n ? '-' : ''

  let ipv4 = 'Out of 32-bit range'
  if (val >= 0n && val <= 0xffffffffn) {
    const n = Number(val)
    ipv4 = `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`
  }

  let signed32 = 'Out of 32-bit range'
  if (val >= 0n && val <= 0xffffffffn) {
    signed32 = String(Number(val) | 0)
  } else if (val >= -0x80000000n && val < 0n) {
    signed32 = String(Number(val))
  }

  return {
    value: val,
    bitLength: abs === 0n ? 1 : binRaw.length,
    decimal: val.toString(10),
    hex: `${sign}0x${abs.toString(16).toUpperCase()}`,
    binary: `${sign}0b${binRaw}`,
    binaryGrouped: `${sign}${grouped}`,
    octal: `${sign}0o${abs.toString(8)}`,
    base32: `${sign}${abs.toString(32).toUpperCase()}`,
    base36: `${sign}${abs.toString(36).toUpperCase()}`,
    base58: encodeBase58(val),
    ipv4,
    signed32,
  }
}
