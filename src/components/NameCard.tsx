import { Bookmark, Check, Copy } from 'lucide-react'
import type { GeneratedName } from '../types'
import { LANGUAGES, languageName } from '../data/languages'

interface Props {
  name: GeneratedName
  index: number
  favorite: boolean
  copied: boolean
  copyFailed: boolean
  onOpen: () => void
  onCopy: () => void
  onFavorite: () => void
}

/**
 * One name, at a glance.
 *
 * The card shows five things and stops: the name, how to say it, one line of meaning, the
 * language it was made in, and the two actions. Roots and derivation live in the detail
 * panel — putting them here would turn a list you scan into a page you read, and the
 * whole point of the grid is to let someone find the two names worth opening.
 *
 * The card is a button, and the two actions are buttons inside it. Nested interactive
 * elements are invalid HTML, so the card's own hit area is an absolutely-positioned
 * overlay behind the actions instead — one tab stop for "open", then the two actions,
 * which is also the order someone reads them in.
 */
export function NameCard({
  name, index, favorite, copied, copyFailed, onOpen, onCopy, onFavorite,
}: Props) {
  // One language for a name formed by that language's rules; two for a blend. A euphonic
  // ending is a sound, not a language, and is not listed as one.
  const codes = [...new Set(name.roots.map((usage) => usage.root.language))]
    .filter((code) => code !== 'euphonic')
  const languages = codes.map(languageName)
  const invented = codes.some((code) => LANGUAGES[code]?.provenance === 'constructed')

  return (
    <li
      className="surface surface-hover rise group relative flex flex-col p-5"
      style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}
    >
      {/* The card's hit area. Covers the card, sits under the action buttons. */}
      <button
        type="button"
        onClick={onOpen}
        className="absolute inset-0 z-0 rounded-[10px]"
        aria-label={`${name.name} — see the roots it was built from`}
      />

      <div className="pointer-events-none relative z-10">
        <h3 className="font-serif text-[27px] leading-tight font-medium text-ink-50">
          {name.name}
        </h3>
        <p className="mt-1.5 font-mono text-base tracking-wide text-brass-400">
          {name.pronunciation}
        </p>
        <p className="mt-3 text-base leading-relaxed text-ink-300">
          {name.interpretation}
        </p>
        {/* Which language made it. A name formed inside one language is that language's
            kind of word, and an invented language is said to be one here, on the card,
            not only in the panel behind it. */}
        <p className="label mt-3">
          {languages.join(' + ')}
          {invented && <span className="text-brass-400"> · invented</span>}
        </p>
      </div>

      <div className="relative z-10 mt-5 flex items-center gap-1 pt-1">
        <button
          type="button"
          onClick={onFavorite}
          aria-pressed={favorite}
          className={`icon-btn ${
            favorite
              ? 'text-brass-400 hover:text-brass-300'
              : 'text-ink-300 hover:text-ink-100'
          }`}
          title={favorite ? `Remove ${name.name} from kept names` : `Keep ${name.name}`}
        >
          <Bookmark
            className="h-[17px] w-[17px]"
            fill={favorite ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span className="sr-only">
            {favorite ? `Remove ${name.name} from kept names` : `Keep ${name.name}`}
          </span>
        </button>

        <button
          type="button"
          onClick={onCopy}
          className="icon-btn text-ink-300 hover:text-ink-100"
          title={`Copy ${name.name}`}
        >
          {copied ? (
            <Check className="h-[17px] w-[17px] text-brass-400" aria-hidden="true" />
          ) : (
            <Copy className="h-[17px] w-[17px]" aria-hidden="true" />
          )}
          <span className="sr-only">Copy {name.name}</span>
        </button>

        {/* Announced on copy. aria-live rather than a toast: it is one word of feedback
            and a toast would cover the grid to say it. The tick already shows a copy that
            worked, so only one that did not is put in words for everyone. */}
        <span className={copyFailed ? 'text-base text-brass-200' : 'sr-only'} aria-live="polite">
          {copied ? `${name.name} copied` : copyFailed ? 'Couldn’t copy' : ''}
        </span>

        <span className="ml-auto font-mono text-base text-ink-300">
          {name.syllables} syl
        </span>
      </div>
    </li>
  )
}
