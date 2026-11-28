// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.

export type SchemaTarget = 'ts' | 'json-schema' | 'zod' | 'go' | 'python' | 'graphql'

export const SAMPLE_PAYLOAD = JSON.stringify(
  {
    id: 'ord_9042',
    customer: { name: 'Ada Lovelace', verified: true },
    total: 149.5,
    tags: ['priority', 'hardware'],
    items: [
      { sku: 'KB-01', qty: 1, price: 149.5 },
    ],
  },
  null,
  2,
)

function pascal(s: string): string {
  return (
    s
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : ''))
      .join('') || 'Root'
  )
}

function snake(s: string): string {
  return s
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .toLowerCase()
}

function genTypeScript(data: unknown, rootName: string): string {
  const blocks: string[] = []
  function infer(val: unknown, name: string): string {
    if (val === null) return 'null'
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]'
      const elem = infer(val[0], name.replace(/s$/i, '') || 'Item')
      return `${elem}[]`
    }
    if (typeof val === 'object') {
      const iface = pascal(name)
      const lines = Object.entries(val as Record<string, unknown>).map(
        ([k, v]) => `  ${/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k)}: ${infer(v, k)}`,
      )
      blocks.push(`export interface ${iface} {\n${lines.join('\n')}\n}`)
      return iface
    }
    return typeof val
  }
  const top = infer(data, rootName)
  if (blocks.length === 0) return `export type ${pascal(rootName)} = ${top}\n`
  return blocks.reverse().join('\n\n') + '\n'
}

function genJsonSchema(data: unknown, rootName: string): string {
  function infer(val: unknown): Record<string, unknown> {
    if (val === null) return { type: 'null' }
    if (Array.isArray(val)) {
      return { type: 'array', items: val.length > 0 ? infer(val[0]) : {} }
    }
    if (typeof val === 'object') {
      const entries = Object.entries(val as Record<string, unknown>)
      const properties: Record<string, unknown> = {}
      for (const [k, v] of entries) properties[k] = infer(v)
      return { type: 'object', properties, required: entries.map(([k]) => k) }
    }
    if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' }
    return { type: typeof val }
  }
  const schema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: pascal(rootName),
    ...infer(data),
  }
  return JSON.stringify(schema, null, 2) + '\n'
}

function genZod(data: unknown, rootName: string): string {
  function infer(val: unknown, indent: string): string {
    if (val === null) return 'z.null()'
    if (Array.isArray(val)) {
      return `z.array(${val.length > 0 ? infer(val[0], indent) : 'z.unknown()'})`
    }
    if (typeof val === 'object') {
      const inner = Object.entries(val as Record<string, unknown>)
        .map(([k, v]) => `${indent}  ${k}: ${infer(v, indent + '  ')},`)
        .join('\n')
      return `z.object({\n${inner}\n${indent}})`
    }
    if (typeof val === 'string') return 'z.string()'
    if (typeof val === 'number') return 'z.number()'
    if (typeof val === 'boolean') return 'z.boolean()'
    return 'z.unknown()'
  }
  const nm = pascal(rootName)
  return `import { z } from 'zod'\n\nexport const ${nm}Schema = ${infer(data, '')}\n\nexport type ${nm} = z.infer<typeof ${nm}Schema>\n`
}

function genGo(data: unknown, rootName: string): string {
  const blocks: string[] = []
  function infer(val: unknown, name: string): string {
    if (val === null) return 'any'
    if (Array.isArray(val)) {
      return `[]${val.length > 0 ? infer(val[0], name.replace(/s$/i, '') || 'Item') : 'any'}`
    }
    if (typeof val === 'object') {
      const st = pascal(name)
      const lines = Object.entries(val as Record<string, unknown>).map(
        ([k, v]) => `\t${pascal(k)} ${infer(v, k)} \`json:"${k}"\``,
      )
      blocks.push(`type ${st} struct {\n${lines.join('\n')}\n}`)
      return st
    }
    if (typeof val === 'string') return 'string'
    if (typeof val === 'boolean') return 'bool'
    if (typeof val === 'number') return Number.isInteger(val) ? 'int64' : 'float64'
    return 'any'
  }
  infer(data, rootName)
  return `package model\n\n${blocks.reverse().join('\n\n')}\n`
}

function genPython(data: unknown, rootName: string): string {
  const blocks: string[] = []
  function infer(val: unknown, name: string): string {
    if (val === null) return 'Optional[Any]'
    if (Array.isArray(val)) {
      return `list[${val.length > 0 ? infer(val[0], name.replace(/s$/i, '') || 'Item') : 'Any'}]`
    }
    if (typeof val === 'object') {
      const cls = pascal(name)
      const lines = Object.entries(val as Record<string, unknown>).map(
        ([k, v]) => `    ${snake(k)}: ${infer(v, k)}`,
      )
      blocks.push(`@dataclass\nclass ${cls}:\n${lines.join('\n') || '    pass'}`)
      return cls
    }
    if (typeof val === 'string') return 'str'
    if (typeof val === 'boolean') return 'bool'
    if (typeof val === 'number') return Number.isInteger(val) ? 'int' : 'float'
    return 'Any'
  }
  infer(data, rootName)
  return `from dataclasses import dataclass\nfrom typing import Any, Optional\n\n\n${blocks.join('\n\n\n')}\n`
}

function genGraphql(data: unknown, rootName: string): string {
  const blocks: string[] = []
  function infer(val: unknown, name: string): string {
    if (val === null) return 'String'
    if (Array.isArray(val)) {
      return `[${val.length > 0 ? infer(val[0], name.replace(/s$/i, '') || 'Item') : 'String'}!]!`
    }
    if (typeof val === 'object') {
      const tName = pascal(name)
      const lines = Object.entries(val as Record<string, unknown>).map(
        ([k, v]) => `  ${k}: ${infer(v, k)}`,
      )
      blocks.push(`type ${tName} {\n${lines.join('\n')}\n}`)
      return `${tName}!`
    }
    if (typeof val === 'string') return 'String!'
    if (typeof val === 'boolean') return 'Boolean!'
    if (typeof val === 'number') return Number.isInteger(val) ? 'Int!' : 'Float!'
    return 'String'
  }
  infer(data, rootName)
  return blocks.reverse().join('\n\n') + '\n'
}

export function generateSchemaCode(
  jsonText: string,
  rootName: string,
  target: SchemaTarget,
): { code: string; ext: string } {
  const data = JSON.parse(jsonText) as unknown
  if (target === 'ts') return { code: genTypeScript(data, rootName), ext: 'ts' }
  if (target === 'json-schema') return { code: genJsonSchema(data, rootName), ext: 'schema.json' }
  if (target === 'zod') return { code: genZod(data, rootName), ext: 'zod.ts' }
  if (target === 'go') return { code: genGo(data, rootName), ext: 'go' }
  if (target === 'python') return { code: genPython(data, rootName), ext: 'py' }
  return { code: genGraphql(data, rootName), ext: 'graphql' }
}
