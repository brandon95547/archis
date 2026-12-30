import type { GeneratedName, RootUsage } from '../types'
import { LANGUAGES } from '../data/languages'

/**
 * The kept list as text someone can send to a friend or a client.
 *
 * A kept name is held in one browser only, so until now the only way out was copying names
 * one at a time. This turns the whole list into a plain-text page: what each name means,
 * the roots it was built from, and how those roots were joined — the same account the
 * detail panel gives, written for someone who never sees the app.
 *
 * Plain text rather than a table or a web page because it has to survive a paste into a
 * message, an email or a document, and open on any machine without anything to install.
 */

/** How a root's language is described when the reader may not know the tradition. */
function languageLabel(id: string): string {
  const language = LANGUAGES[id]
  if (!language) return id
  if (language.provenance === 'constructed') return `${language.name} (invented by J. R. R. Tolkien)`
  if (language.provenance === 'reconstructed') return `${language.name} (reconstructed)`
  if (language.provenance === 'phonetic') return `${language.name} (sound only)`
  return language.name
}

/** "head — what the name is" rather than "Head — what the name is" mid-sentence. */
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

/** One root, as a line of the list. The role only helps when there is more than one root. */
function rootLine(usage: RootUsage, withRole: boolean): string {
  const role = withRole && usage.role ? ` (${lowerFirst(usage.role)})` : ''
  return `${usage.root.form} — ${languageLabel(usage.root.language)}, "${usage.root.gloss}"${role}`
}

/**
 * The whole list, in the order the names are kept (newest first, as they are shown).
 *
 * `date` is a parameter so the checks can pin it; the app passes nothing and gets today.
 */
export function formatKeptList(names: GeneratedName[], date: Date = new Date()): string {
  const saved = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const lines: string[] = [
    'Archis — kept names',
    `${names.length} ${names.length === 1 ? 'name' : 'names'}, saved ${saved}`,
    '',
    'Each name here is a new word, made from real roots in old languages. The roots are dictionary words; the names are not historical words.',
  ]

  if (names.length === 0) {
    lines.push('', 'No names kept.')
  }

  names.forEach((name, index) => {
    const multiple = name.roots.length > 1
    lines.push('', `${index + 1}. ${name.name}`, `   Say: ${name.pronunciation}`, `   Meaning: ${name.interpretation}`)

    if (multiple) {
      lines.push('   Built from:')
      for (const usage of name.roots) {
        lines.push(`   - ${rootLine(usage, true)}`)
      }
    } else if (name.roots.length === 1) {
      lines.push(`   Built from: ${rootLine(name.roots[0], false)}`)
    }

    if (name.blendNote) {
      const heading = name.language ? 'How it was formed' : 'How it was blended'
      lines.push(`   ${heading}: ${name.blendNote}`)
    }

    if (name.variants.length > 0) {
      lines.push(`   Close spellings: ${name.variants.join(', ')}`)
    }
  })

  lines.push('', 'Made with Archis — https://archis.skylanex.com', '')
  return lines.join('\n')
}

/** A dated file name, so two saved copies do not overwrite each other. */
export function keptListFilename(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `archis-kept-names-${day}.txt`
}
