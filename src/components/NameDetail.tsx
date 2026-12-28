import { Bookmark, Check, Copy, X } from 'lucide-react'
import { Fragment, useEffect, useRef, type ReactNode } from 'react'
import type { GeneratedName } from '../types'
import { LANGUAGES } from '../data/languages'
import { checkedAgainst } from '../data/sources'

/**
 * What the badge on a root says when the root is anything other than a word found in
 * surviving texts. An attested root gets no badge: that is the ordinary case.
 */
const PROVENANCE_LABEL: Record<string, string> = {
  reconstructed: 'Reconstructed',
  constructed: 'Invented language',
  phonetic: 'Sound only',
}

/** One line of the working: a label, and the letters it refers to. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-base uppercase tracking-wider text-ink-300">{label}</dt>
      <dd className="min-w-0 font-mono text-base text-ink-100 [overflow-wrap:anywhere]">{children}</dd>
    </>
  )
}

interface Props {
  name: GeneratedName
  favorite: boolean
  copied: boolean
  copyFailed: boolean
  onClose: () => void
  onCopy: (text: string) => void
  onFavorite: () => void
}

/**
 * Where a name explains itself.
 *
 * Everything the card left out: the two roots with their language, era and meaning, what
 * the join actually did to them, the full reading, and the spellings the name could
 * equally have had. This is the half of the product that makes a coined name usable —
 * without it there is no way to tell a considered blend from a random one.
 *
 * A real modal: focus moves in on open and returns on close, Escape closes, Tab is
 * trapped, and the page behind it cannot scroll.
 */
export function NameDetail({ name, favorite, copied, copyFailed, onClose, onCopy, onFavorite }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  // Kept in a ref so that the effect below runs once per opening. The page hands over a new
  // onClose on every render, and Keep and Copy both render it: with onClose as a dependency
  // each of them took focus off the button just pressed and put it back on the panel.
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])

  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement
    // Focus the panel itself rather than the first control: a dialog that opens with the
    // close button focused reads as "press this", and the first thing here to read is the
    // name, not a way out.
    panel.current?.focus()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close.current()
        return
      }
      if (event.key !== 'Tab' || !panel.current) return

      // Trap. Without this, Tab walks out of the dialog into the page behind it, which is
      // still there and still interactive to a screen reader.
      const focusable = panel.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (event.shiftKey && (active === first || active === panel.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      returnFocus.current?.focus()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Scrim. Click-outside-to-close is a pointer convenience that duplicates the × and
          the Escape key, so it is hidden from assistive tech rather than announced as a
          second Close control the size of the screen. */}
      <button
        type="button"
        onClick={onClose}
        tabIndex={-1}
        aria-hidden="true"
        className="fixed inset-0 bg-ink-950/85 backdrop-blur-[2px]"
      />

      <div className="relative flex min-h-full items-start justify-center p-4 sm:p-8">
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby="archis-detail-name"
          tabIndex={-1}
          className="surface rise w-full max-w-2xl overflow-hidden focus:outline-none"
        >
          {/* ── heading ─────────────────────────────────────────────────── */}
          {/* On a phone the actions take a row of their own above the name: beside it they
              leave a long name about 80 px. The name shrinks a little with the screen, and
              one that still does not fit breaks rather than running off the panel. */}
          <header className="flex flex-col-reverse gap-2 border-b border-ink-800 p-6 pt-3 sm:flex-row sm:items-start sm:gap-4 sm:p-8">
            <div className="min-w-0 sm:flex-1">
              <h2
                id="archis-detail-name"
                className="font-serif text-[clamp(28px,9vw,40px)] leading-none font-medium text-ink-50 [overflow-wrap:anywhere] sm:text-[52px]"
              >
                {name.name}
              </h2>
              <p className="mt-3 font-mono text-base tracking-wide text-brass-400">
                {name.pronunciation}
              </p>
              <p className={copyFailed ? 'mt-3 text-base text-brass-200' : 'sr-only'} aria-live="polite">
                {copied
                  ? `${name.name} copied`
                  : copyFailed
                    ? 'Couldn’t copy the name. Select it above and copy it yourself.'
                    : ''}
              </p>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-200">
                {name.meaning}
              </p>
            </div>

            <div className="-mr-3 flex shrink-0 items-center justify-end gap-1 sm:mr-0">
              <button
                type="button"
                onClick={onFavorite}
                aria-pressed={favorite}
                className={`icon-btn ${
                  favorite ? 'text-brass-400 hover:text-brass-300' : 'text-ink-300 hover:text-ink-100'
                }`}
              >
                <Bookmark
                  className="h-[18px] w-[18px]"
                  fill={favorite ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span className="sr-only">{favorite ? 'Remove from kept names' : 'Keep this name'}</span>
              </button>
              <button
                type="button"
                onClick={() => onCopy(name.name)}
                className="icon-btn text-ink-300 hover:text-ink-100"
              >
                {copied ? (
                  <Check className="h-[18px] w-[18px] text-brass-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
                <span className="sr-only">Copy {name.name}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="icon-btn text-ink-300 hover:text-ink-100"
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
                <span className="sr-only">Close</span>
              </button>
            </div>
          </header>

          {/* ── the roots ───────────────────────────────────────────────── */}
          <section className="border-b border-ink-800 p-6 sm:p-8">
            <h3 className="label mb-4">Built from</h3>
            <ol className="space-y-3">
              {name.roots.map((usage) => {
                const language = LANGUAGES[usage.root.language]
                const { form, stem, gloss } = usage.root
                // Three forms of the same root, and they are genuinely different things:
                // how the tradition writes it, the ASCII shape the engine can cut up, and
                // the piece this name actually took. Showing only the first two would hide
                // the trim; showing only the last would hide where it came from.
                const isSuffix = usage.position === 'tail'
                const surface = usage.surface ?? usage.contribution

                return (
                  <li
                    key={`${usage.position}-${usage.root.id}`}
                    className="rounded-lg border border-ink-800 bg-ink-850 p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="rounded bg-ink-800 px-1.5 py-0.5 text-base uppercase tracking-wider text-brass-400">
                        {usage.role ?? (isSuffix ? 'Suffix — ends the name' : 'Root — opens the name')}
                      </span>
                      {language?.provenance !== 'attested' && (
                        <span className="rounded border border-ink-700 px-1.5 py-0.5 text-base uppercase tracking-wider text-ink-300">
                          {PROVENANCE_LABEL[language?.provenance ?? 'phonetic']}
                        </span>
                      )}
                    </div>

                    <p className="font-serif text-xl text-ink-50">{form}</p>
                    <p className="mt-1.5 text-base leading-relaxed text-ink-200">{gloss}</p>

                    <dl className="mt-4 grid grid-cols-1 items-baseline min-[400px]:grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-t border-ink-800 pt-3">
                      <Fact label="Pulled from">
                        <span className="text-ink-100">{language?.name ?? usage.root.language}</span>
                        {language?.era && (
                          <span className="text-ink-300"> · {language.era}</span>
                        )}
                      </Fact>

                      {/* The citation form carries diacritics the engine cannot join on, so
                          the stem is a real second form, not a repetition — but only worth
                          a row when it differs. */}
                      {usage.shape ? (
                        // Formed by the language's own rule: say which form of the word
                        // the rule called for.
                        <Fact label="In the name">
                          <span className="text-brass-400">{usage.contribution}</span>
                          <span className="text-base text-ink-300"> — {usage.shape}</span>
                        </Fact>
                      ) : (
                        <>
                          {stem !== form.toLowerCase() && (
                            <Fact label="Blendable stem">{stem}</Fact>
                          )}

                          <Fact label={isSuffix ? 'Suffix used' : 'Root used'}>
                            <span className="text-brass-400">
                              {isSuffix ? `-${usage.contribution}` : usage.contribution}
                            </span>
                            <span className="text-base text-ink-300">
                              {usage.contribution === stem
                                ? ' — the whole stem'
                                : ` — cut back from "${stem}"`}
                            </span>
                          </Fact>

                          {/* Only when the seam ate a letter. Saying "gave -thia" when the
                              name reads "-hia" is the kind of small lie that makes a
                              derivation untrustworthy. */}
                          {surface !== usage.contribution && (
                            <Fact label="In the name">
                              <span className="text-brass-400">{surface}</span>
                              <span className="text-base text-ink-300">
                                {' '}— the seam took the rest
                              </span>
                            </Fact>
                          )}
                        </>
                      )}

                      {/* How far the entry itself has been checked. Said either way: an
                          unchecked root that looked the same as a checked one would make
                          the check worthless. */}
                      {usage.root.status && (
                        <Fact label="Checked">
                          {usage.root.status === 'verified' ? (
                            <span className="text-ink-100">Against {checkedAgainst(usage.root.checkedBy)}</span>
                          ) : (
                            <span className="text-ink-300">One dictionary only — not confirmed by a second</span>
                          )}
                        </Fact>
                      )}
                    </dl>
                  </li>
                )
              })}
            </ol>
          </section>

          {/* ── how it was joined ───────────────────────────────────────── */}
          <section className="border-b border-ink-800 p-6 sm:p-8">
            <h3 className="label mb-3">{name.language ? 'How it was formed' : 'How they were blended'}</h3>
            <p className="text-base leading-relaxed text-ink-200">{name.blendNote}</p>

            {name.derivation && name.derivation.length > 0 ? (
              <>
                {/* Every piece labelled with the language it came from, including the
                    pieces that came from no language at all. A sum you can check. */}
                <div className="mt-4 flex flex-wrap items-start gap-x-2.5 gap-y-3 font-mono text-base">
                  {name.derivation.map((part, index) => {
                    const root = name.roots.find((u) => u.root.id === part.rootId)?.root
                    const language = root ? LANGUAGES[root.language] : undefined
                    return (
                      <Fragment key={`${part.label}-${index}`}>
                        {index > 0 && <span className="pt-0.5 text-ink-400">+</span>}
                        <span className="flex flex-col gap-1">
                          <span className={part.kind === 'root' ? 'text-ink-50' : 'text-ink-300'}>
                            {part.text}
                          </span>
                          <span className="text-base uppercase tracking-wider text-ink-300">
                            {language ? `${language.name} ${part.label}` : part.label}
                            {part.gloss && ` — “${part.gloss}”`}
                          </span>
                        </span>
                      </Fragment>
                    )
                  })}
                  <span className="pt-0.5 text-ink-400">→</span>
                  <span className="flex flex-col gap-1">
                    <span className="text-brass-400">{name.name.toLowerCase()}</span>
                    <span className="text-base uppercase tracking-wider text-ink-300">
                      the name
                    </span>
                  </span>
                </div>

                {/* The parts add up to the name unless cluster repair changed a letter on
                    the way. When they do not, say so rather than let the arrow imply a
                    sum that does not hold. */}
                {name.derivation.map((p) => p.text).join('') !== name.name.toLowerCase() && (
                  <p className="mt-3 text-base leading-relaxed text-ink-300">
                    The letters shifted slightly at the seam — a crowded consonant run was
                    opened so the name could be said.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-3 font-mono text-base text-ink-300">
                {name.roots.map((usage, index) => (
                  <Fragment key={usage.root.id}>
                    {index > 0 && <span className="mx-2 text-ink-400">+</span>}
                    {usage.contribution}
                  </Fragment>
                ))}
                <span className="mx-2 text-ink-400">→</span>
                <span className="text-brass-400">{name.name.toLowerCase()}</span>
              </p>
            )}
          </section>

          {/* ── variants ────────────────────────────────────────────────── */}
          {name.variants.length > 0 && (
            <section className="border-b border-ink-800 p-6 sm:p-8">
              <h3 className="label mb-3">Close spellings</h3>
              <div className="flex flex-wrap gap-2">
                {name.variants.map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => onCopy(variant)}
                    className="rounded-md border border-ink-800 px-3 py-1.5 font-serif text-base text-ink-200 transition-colors hover:border-ink-600 hover:text-ink-50"
                    title={`Copy ${variant}`}
                  >
                    {variant}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-base leading-relaxed text-ink-300">
                These roots reach English through transliteration, and transliteration was
                never settled — the same letter is one scholar's k and another's c.
              </p>
            </section>
          )}

          {/* ── the standing disclaimer ─────────────────────────────────── */}
          <footer className="bg-ink-850 p-6 sm:px-8">
            <p className="text-base leading-relaxed text-ink-300">
              <span className="text-ink-200">{name.name} is a new word.</span>{' '}
              {name.language
                ? 'It was formed here from the words above, the way their language forms words — it is not a word that language is recorded as having.'
                : 'It was coined here by blending the roots above, which no language ever did — it is not a historical word.'}{' '}
              It was checked against every headword in the dictionaries Archis is built
              from and is not among them. That is not proof that nobody has ever used it.
            </p>
          </footer>
        </div>
      </div>
    </div>
  )
}
