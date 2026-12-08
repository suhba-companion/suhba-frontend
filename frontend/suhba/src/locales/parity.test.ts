import { describe, it, expect } from 'vitest'
import de from './de.json'
import en from './en.json'

type Tree = { [key: string]: unknown }

/** Every leaf, plus a marker for array length so a dropped legal section shows up. */
function paths(node: Tree, prefix = ''): string[] {
  return Object.entries(node).flatMap(([key, value]) => {
    const here = prefix + key
    if (Array.isArray(value)) return [`${here}[${value.length}]`]
    if (value !== null && typeof value === 'object') return paths(value as Tree, `${here}.`)
    return [here]
  })
}

/** "{{count}} Orte" -> ["count"] */
function placeholders(value: string): string[] {
  return [...value.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort()
}

function leaves(node: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(node)) {
    const here = prefix + key
    if (typeof value === 'string') out[here] = value
    else if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(out, leaves(value as Tree, `${here}.`))
    }
  }
  return out
}

describe('locale files', () => {
  it('have exactly the same keys', () => {
    expect(paths(en as Tree).sort()).toEqual(paths(de as Tree).sort())
  })

  it('use the same interpolation placeholders in both languages', () => {
    const deLeaves = leaves(de as Tree)
    const enLeaves = leaves(en as Tree)
    for (const [key, value] of Object.entries(deLeaves)) {
      expect(placeholders(enLeaves[key] ?? ''), key).toEqual(placeholders(value))
    }
  })

  it('leaves no English value empty', () => {
    for (const [key, value] of Object.entries(leaves(en as Tree))) {
      expect(value.trim(), key).not.toBe('')
    }
  })
})
