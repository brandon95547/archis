import type { Root } from '../types'

/**
 * The root database.
 *
 * The hand-written lexicon is a few hundred roots and ships with the app. This is the
 * other half: tens of thousands of roots taken from dictionaries, far too many to
 * download before the first name. So it is cut into shards by a hash of the English word
 * each root means, and a search fetches only the handful of shards that hold the words it
 * used. scripts/build_roots.py writes them and says where every entry came from.
 *
 * A shard holds these, keyed by an English word:
 *   · `r` — the roots that mean it, in every language that has one
 *   · `t` — the words near it, for a query word that has no root of its own: three tiers
 *     of kin and, for a noun of action, the nouns of its verb
 *   · `a` — its field: the meanings it is associated with, near and wider, which a search
 *     follows outward from what was typed — the near ones grouped by the sense of the
 *     word they belong to, with the cues that place each sense. scripts/build_field.py
 *     writes these.
 *   · `x` — the meanings here that take no kinship ending
 */

/** Must match SHARDS in scripts/build_roots.py. */
export const SHARDS = 512

/**
 * language, citation form, blending stem, gloss, meanings, part of speech, weight,
 * whole word, combining stem (empty when the same), audit status, checked against,
 * takes kinship endings
 */
type Row = [string, string, string, string, string, 'n' | 'v' | 'a', number, string, string, 'v' | 'u' | 'f', string, 0 | 1]

/** A typed word's entry, and never something every object inherits, as "constructor" is. */
const own = <T>(table: Record<string, T>, word: string): T | undefined =>
  Object.hasOwn(table, word) ? table[word] : undefined

const STATUS = { v: 'verified', u: 'unconfirmed', f: 'flagged' } as const

export interface Shard {
  t: Record<string, string>
  r: Record<string, Row[]>
  /** "near|wider", each a list of "word:pos" (or a bare word, for any part of speech). */
  a?: Record<string, string>
  /** Meanings that take no kinship or diminutive ending: "son of the running". */
  x: string[]
}

export type ShardLoader = (index: number) => Promise<Shard>

/** FNV-1a, 32 bit — the same number scripts/build_roots.py computes. */
export function shardOf(word: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < word.length; i += 1) {
    hash = Math.imul(hash ^ word.charCodeAt(i), 0x01000193) >>> 0
  }
  return hash % SHARDS
}

/** What the database knows about one English word. */
export interface Entry {
  /** Roots that mean exactly this. Empty when no language here has a word for it. */
  roots: Root[]
  /**
   * Nearby meanings in three tiers, closest first: synonyms, kin, distant kin. Each is
   * written "word:pos" — "fleet:a" is fleet the adjective, and only its adjective roots.
   */
  near: [string[], string[], string[]]
  /**
   * For a noun that names an action — "generation" — the act and the doer of its verb:
   * creation, maker. What the word was probably typed to mean, beside what it is filed as.
   */
  acts: string[]
  /** True when the meaning names an act or a process, which cannot have a son. */
  kinless: boolean
  /**
   * What the word is associated with, beyond what means the same: `near` is its own
   * neighbourhood — a kind of it, a part of it, what it is built on — and `wider` one
   * step out. Written like `near`: "melody:n". Empty when nothing is known.
   *
   * `groups` is the near links again, by the sense of the word they belong to — string
   * is cord, and is what a fiddle has — each with the `cues` that place that sense. A
   * search that reached the word in one sense follows only the groups that fit it.
   */
  field: { near: string[]; wider: string[]; groups: { links: string[]; cues: string[] }[] }
}

const toRoot = ([language, form, stem, gloss, meanings, pos, weight, word, comb, status, by, kin]: Row): Root => {
  const concepts = meanings.split(' ')
  return {
    // Stable across rebuilds as long as the root itself is: a kept name stores its roots
    // whole, but the id is also what stops one root entering a pool twice.
    id: `${language}:${stem}:${concepts[0]}`,
    form,
    stem,
    language,
    gloss,
    concepts,
    weight,
    pos,
    word: word || undefined,
    comb: comb || word || undefined,
    status: STATUS[status],
    checkedBy: by || undefined,
    kin: kin === 1,
  }
}

export class RootDatabase {
  private readonly load: ShardLoader
  private readonly cache = new Map<number, Promise<Shard>>()

  constructor(load: ShardLoader) {
    this.load = load
  }

  private shard(index: number): Promise<Shard> {
    let pending = this.cache.get(index)
    if (!pending) {
      pending = this.load(index)
      // A failed fetch must not be remembered: the next search should try again rather
      // than inherit a rejection from a dropped connection.
      pending.catch(() => this.cache.delete(index))
      this.cache.set(index, pending)
    }
    return pending
  }

  /** Everything known about each word, fetched together. Unknown words come back empty. */
  async lookup(words: Iterable<string>): Promise<Map<string, Entry>> {
    const wanted = [...new Set(words)]
    const shards = await Promise.all(wanted.map((word) => this.shard(shardOf(word))))

    const out = new Map<string, Entry>()
    wanted.forEach((word, i) => {
      const shard = shards[i]
      const tiers = (own(shard.t, word) ?? '').split('|').map((tier) => tier.split(' ').filter(Boolean))
      // near | wider | the cues of each group, ";" between groups | each near link's group
      const [nearest = '', further = '', cued = '', owners = ''] = (own(shard.a ?? {}, word) ?? '').split('|')
      const links = nearest.split(' ').filter(Boolean)
      const groups = cued.split(';').map((cues, group) => ({
        links: links.filter((_, index) => Number(owners[index] ?? 0) === group),
        cues: cues.split(' ').filter(Boolean),
      })).filter((group) => group.links.length > 0)
      out.set(word, {
        roots: (own(shard.r, word) ?? []).map(toRoot),
        near: [tiers[0] ?? [], tiers[1] ?? [], tiers[2] ?? []],
        acts: tiers[3] ?? [],
        kinless: (shard.x ?? []).includes(word),
        field: { near: links, wider: further.split(' ').filter(Boolean), groups },
      })
    })
    return out
  }
}
