/**
 * Checks for the text of the kept list — the version people copy or save.
 *
 *     npm test
 *
 * Real names from the engine, so the list is checked against the shapes the app actually
 * produces, not against a hand-made example that can drift from them.
 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { LocalNameService } from '../src/services/localNameService'
import { formatKeptList, keptListFilename } from '../src/lib/keptList'
import type { GeneratedName, Refinements, Root, RootUsage } from '../src/types'
import type { Shard } from '../src/data/roots'

const generated = fileURLToPath(new URL('../src/data/generated/', import.meta.url))
const load = async (index: number): Promise<Shard> =>
  JSON.parse(await readFile(`${generated}shards/${index}.json`, 'utf8'))
const loadAttested = async () => new Uint8Array(await readFile(`${generated}attested.bin`))

const TODAY = new Date(2026, 11, 30)
const base: Refinements = { length: 'medium', sound: 'balanced', era: 'balanced', count: 60, mix: false }

const service = new LocalNameService(load, loadAttested)
const formed = (await service.generate({ query: 'wolf, night', refinements: base })).names
const blended = (await service.generate({ query: 'wolf, night', refinements: { ...base, mix: true } })).names

const single = formed.find((n) => n.roots.length === 1)!
const compound = formed.find((n) => n.roots.length > 1)!
const invented = formed.find((n) => n.roots.some((u) => u.root.language === 'quenya' || u.root.language === 'sindarin'))!
const mixed = blended.find((n) => !n.language && n.variants.length > 0)!
const picked = [single, compound, invented, mixed]

assert.ok(single && compound && invented && mixed, 'the engine no longer returns the shapes this test needs')

const text = formatKeptList(picked, TODAY)

// Header, count and date.
assert.ok(text.startsWith('Archis — kept names\n4 names, saved 30 December 2026\n'), 'header and saved date')
assert.ok(text.includes('The roots are dictionary words; the names are not historical words.'))
assert.ok(text.endsWith('Made with Archis — https://archis.skylanex.com\n'), 'ends cleanly')

// The names appear in the order kept, numbered.
const positions = picked.map((n) => text.indexOf(`. ${n.name}\n`))
assert.ok(positions.every((p) => p > 0), 'every name is listed')
assert.deepEqual([...positions].sort((a, b) => a - b), positions, 'the list keeps the order it was given')
assert.ok(text.includes('1. ' + picked[0].name))

// Each name says how to say it and what it means.
for (const n of picked) {
  assert.ok(text.includes(`   Say: ${n.pronunciation}\n`), `${n.name}: pronunciation`)
  assert.ok(text.includes(`   Meaning: ${n.interpretation}\n`), `${n.name}: meaning`)
}

// One root reads on one line; several become a list, with roles only then.
assert.ok(text.includes(`   Built from: ${single.roots[0].root.form} — `), 'single root is one line')
assert.ok(text.includes('   Built from:\n   - ' + compound.roots[0].root.form + ' — '), 'compound roots are listed')
assert.ok(
  text.includes(`(${compound.roots[0].role!.charAt(0).toLowerCase()}${compound.roots[0].role!.slice(1)})`),
  'root role is lowercased in brackets',
)
assert.ok(!text.includes('(the whole meaning)'), 'a lone root needs no role')

// How a name was formed, and how a blend was blended.
assert.ok(text.includes('   How it was formed: ' + compound.blendNote))
assert.ok(text.includes('   How it was blended: ' + mixed.blendNote))
assert.ok(text.includes('   Close spellings: ' + mixed.variants.join(', ')))

// An invented language is always named as one.
assert.ok(text.includes('(invented by J. R. R. Tolkien)'), 'invented language is labelled')

// Nothing raw leaks into the text.
assert.ok(!/undefined|\[object Object\]|NaN/.test(text), 'no undefined or object leakage')

// The file name carries the day.
assert.equal(keptListFilename(TODAY), 'archis-kept-names-2026-12-30.txt')

// An empty list is still a valid page.
assert.ok(formatKeptList([], TODAY).includes('No names kept.'))

// A root whose tradition is reconstructed or sound-only is labelled too.
const root = (language: string, gloss = 'night'): RootUsage => ({
  root: {
    id: `x-${language}`, form: 'x', stem: 'x', language, gloss,
    concepts: [], weight: 1,
  } as Root,
  contribution: 'x',
  position: 'head',
})
const edge: GeneratedName = {
  ...single,
  name: 'Xaqah',
  roots: [root('pgmc'), root('euphonic')],
  variants: [],
  blendNote: '',
  language: undefined,
}
const edgeText = formatKeptList([edge], TODAY)
assert.ok(edgeText.includes('(reconstructed)'), 'reconstructed language is labelled')
assert.ok(edgeText.includes('(sound only)'), 'sound-only ending is labelled')
assert.ok(!edgeText.includes('How it was'), 'an empty note is left out')

console.log('kept list checks passed')
