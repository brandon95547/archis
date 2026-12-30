import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Plus, SlidersHorizontal } from 'lucide-react'
import type { GeneratedName, GenerationResult, Refinements } from './types'
import { createNameService } from './services'
import { appendPage } from './services/pages'
import { languageName } from './data/languages'
import { traditions } from './lib/traditions'
import { retryOnFreshPage, takeResumed } from './lib/resume'
import { useFavorites } from './hooks/useFavorites'
import { useCopy } from './hooks/useCopy'
import { SearchBar } from './components/SearchBar'
import { RefinementBar } from './components/RefinementBar'
import { NameCard } from './components/NameCard'
import { NameDetail } from './components/NameDetail'
import { KeptListActions } from './components/KeptList'
import { Introduction, Loading, NoResults, Notice } from './components/states'
import { FeatureStrip, WorkedExamples } from './components/landing'
// The hero photograph covers a box whose shape follows the screen: a phone and a tablet are
// given its middle, cut to their shape, rather than all 2048 px of it.
import hero from './assets/images/archis-hero.webp'
import heroTablet from './assets/images/archis-hero-tablet.webp'
import heroPhone from './assets/images/archis-hero-phone.webp'
import { About, Footer } from './components/about'

const DEFAULT_REFINEMENTS: Refinements = {
  length: 'medium',
  sound: 'balanced',
  era: 'balanced',
  // A search is for looking through, and nine names is not a look. This is how many come
  // back at once; "More names" brings as many again, for as long as the search has them.
  count: 250,
  mix: false,
}

/** The loading skeleton stands for "names are coming", not for each of them. */
const SKELETONS = 12

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`

export default function App() {
  // Built once. The service is a dependency, not state — swapping engines is a config
  // change, and nothing in here should be able to reach for a different one mid-session.
  const service = useMemo(() => createNameService(), [])

  const [query, setQuery] = useState('')
  const [refinements, setRefinements] = useState<Refinements>(DEFAULT_REFINEMENTS)
  const [result, setResult] = useState<GenerationResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<GeneratedName | null>(null)
  const [showKept, setShowKept] = useState(false)
  /** Phones only: the refinements are folded away until asked for, so names come first. */
  const [showOptions, setShowOptions] = useState(false)

  const { favorites, isFavorite, toggle } = useFavorites()
  const { copy, copied, failed } = useCopy()

  /**
   * The last query that was actually run. Refinements re-search against THIS, not against
   * whatever is in the box — someone half-way through typing a new idea who nudges the
   * length slider should get the same search back at a different length, not a search for
   * their unfinished text.
   */
  const searched = useRef('')

  /**
   * Every request goes through here, and only the newest one is allowed to land.
   *
   * Without the token, changing two refinements quickly races: both requests are in
   * flight, and whichever the network returns last wins regardless of which the user asked
   * for second. It is a local service today, so the race is theoretical — and it will stop
   * being theoretical the moment this points at DeepSeek.
   */
  const latest = useRef(0)

  const run = useCallback(
    async (nextQuery: string, nextRefinements: Refinements, exclude: string[] = []) => {
      const text = nextQuery.trim()
      if (!text) return

      const token = latest.current + 1
      latest.current = token
      searched.current = text
      setBusy(true)
      setError(null)

      try {
        const next = await service.generate({ query: text, refinements: nextRefinements, exclude })
        if (latest.current !== token) return
        setResult(exclude.length > 0 && result ? appendPage(result, next) : next)
      } catch (cause) {
        if (latest.current !== token) return
        console.error(cause)
        setError('Something went wrong while making them. Check your connection and try again, or try other words.')
      } finally {
        if (latest.current === token) setBusy(false)
      }
    },
    [service, result],
  )

  useEffect(() => {
    const resumed = takeResumed()
    if (!resumed) return
    setQuery(resumed.query)
    setRefinements(resumed.refinements)
    void run(resumed.query, resumed.refinements)
  }, [run])

  const search = useCallback(
    (override?: string) => {
      setShowKept(false)
      // The hero shrinks as the search starts. Someone who had scrolled to an example would
      // otherwise be left part-way down a page that is no longer that long.
      window.scrollTo(0, 0)
      void run(override ?? query, refinements)
    },
    [query, refinements, run],
  )

  const changeRefinements = useCallback(
    (next: Refinements) => {
      setRefinements(next)
      // Re-search immediately. A refinement that needs a second click to take effect is a
      // form field pretending to be a control.
      if (searched.current) void run(searched.current, next)
    },
    [run],
  )

  const more = useCallback(() => {
    if (!result || !searched.current) return
    void run(searched.current, refinements, result.names.map((n) => n.name))
  }, [refinements, result, run])

  const hasSearched = Boolean(result) || busy || error !== null

  // Counted from the names on screen, whichever service produced them, so the line above
  // the grid cannot say something the grid does not.
  const languages = useMemo(() => traditions(result?.names ?? []), [result])

  /** What a screen reader is told as a search starts and lands. Kept is not a search. */
  const announcement = showKept || !hasSearched
    ? ''
    : busy
      ? 'Finding names'
      : error
        ? 'The names could not be generated.'
        : result?.names.length
          ? `${count(result.names.length, 'name')} from ${count(languages.length, 'tradition')}`
          : 'No names found'

  return (
    <div className="min-h-screen">
      {/* ── hero band ─────────────────────────────────────────────────────
          The photograph runs behind the masthead as well as the search, so the two
          share a container. `isolate` keeps the negative z-indexes from escaping it
          into the rest of the page. */}
      <div className="relative isolate overflow-hidden border-b border-ink-900">
        <picture>
          <source media="(max-width: 639px)" srcSet={heroPhone} />
          <source media="(max-width: 1023px)" srcSet={heroTablet} />
          <img
            src={hero}
            alt=""
            width={2048}
            height={768}
            fetchPriority="high"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
          />
        </picture>
        {/* The veil. The page's OWN background rather than black, so the hero darkens
            toward the colour everything below it already is.
            
            It is a left-weighted GRADIENT and never lighter than the 40% asked for. Flat
            40% measured 3.02:1 under the sub-headline — the photograph averages
            rgb(99,104,104) there, which is far too bright to read 15px type on. The text
            all sits on the left, the statue that earns the photograph is on the right, and
            a gradient serves both: 85% where the words are, 40% over the statue. */}
        <div
          className={`absolute inset-0 -z-10 ${
            // After a search the options run the full width, over the bright side too.
            hasSearched
              ? 'bg-ink-950/80'
              : 'bg-gradient-to-r from-ink-950/85 via-ink-950/60 to-ink-950/40'
          }`}
        />

      {/* ── masthead ────────────────────────────────────────────────────── */}
      <header>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-1 px-5 py-5 sm:px-8">
          {/* A plain link: loading the page afresh is what clears a search. */}
          <a
            href="/"
            className="rounded-lg py-1.5 font-serif text-[23px] font-medium tracking-tight text-ink-50"
          >
            Archis
          </a>

          {/* `contents` on a phone, so the links can drop to a row of their own below. */}
          <div className="contents sm:flex sm:items-center sm:gap-2">
            <nav
              aria-label="Sections"
              className="order-last -mx-3 -mb-3 flex w-[calc(100%+1.5rem)] items-center gap-1 sm:order-none sm:m-0 sm:w-auto"
            >
              {[
                ['How it works', '#how-it-works'],
                ['Examples', '#examples'],
                ['About', '#about'],
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  className="rounded-lg px-3 py-2.5 text-base whitespace-nowrap text-ink-200 transition-colors hover:text-ink-50"
                >
                  {label}
                </a>
              ))}
            </nav>

          <button
            type="button"
            onClick={() => setShowKept((value) => !value)}
            aria-pressed={showKept}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-base transition-colors ${
              showKept
                ? 'border-brass-600 bg-brass-500/10 text-brass-300'
                : 'border-ink-800 text-ink-300 hover:border-ink-600 hover:text-ink-100'
            }`}
          >
            <Bookmark
              className="h-4 w-4"
              fill={showKept ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            Kept
            {favorites.length > 0 && (
              <span className="font-mono text-base text-ink-300">{favorites.length}</span>
            )}
          </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* ── the search ──────────────────────────────────────────────────
            The headline and its paragraph introduce the page. Once a search has run they
            step aside, so the first names are on the first screen. */}
        <section className={hasSearched ? 'pb-6 pt-1 sm:pb-8 sm:pt-4' : 'pb-16 pt-10 sm:pb-20 sm:pt-14'}>
          <h1
            className={hasSearched
              ? 'sr-only'
              : 'max-w-2xl font-serif text-[34px] leading-[1.15] font-medium text-ink-50 sm:text-[44px]'}
          >
            New names, built <span className="text-brass-300">from ancient roots</span>
          </h1>
          {/* ink-200, not the ink-400 this paragraph uses elsewhere: that step is the
              floor against the page's near-black background, and this one sits on a
              photograph. */}
          {!hasSearched && (
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-200">
              Enter the ideas a name should carry. Archis finds the roots that hold them
              across the old languages and blends those roots into words that have never
              been said.
            </p>
          )}

          <div className={hasSearched ? '' : 'mt-9'}>
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={search}
              busy={busy}
              showExamples={!hasSearched}
            />
          </div>

          {hasSearched && (
            <>
              <button
                type="button"
                onClick={() => setShowOptions((value) => !value)}
                aria-expanded={showOptions}
                aria-controls="archis-options"
                className="mt-3 flex min-h-11 items-center gap-2 rounded-lg border border-ink-600 bg-ink-950/60 px-4 text-base text-ink-200 transition-colors hover:text-ink-50 sm:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                {showOptions ? 'Hide options' : 'Options'}
              </button>
              <div
                id="archis-options"
                className={`mt-4 sm:mt-6 sm:block ${showOptions ? '' : 'hidden'}`}
              >
                <RefinementBar value={refinements} onChange={changeRefinements} disabled={busy} />
              </div>
            </>
          )}
        </section>
      </div>
      </div>

      <main className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        {/* ── results ───────────────────────────────────────────────────── */}
        {/* Always in the page, because a live region added along with its words is not read. */}
        <p role="status" className="sr-only">{announcement}</p>

        <section className={hasSearched ? 'mt-6 sm:mt-8' : 'mt-12'} aria-busy={busy}>
          {showKept ? (
            favorites.length === 0 ? (
              <div className="py-16 text-center">
                <Bookmark className="mx-auto h-6 w-6 text-ink-400" aria-hidden="true" />
                <h2 className="mt-5 font-serif text-xl font-medium text-ink-100">
                  Nothing kept yet
                </h2>
                <p className="mt-3 text-base text-ink-300">
                  The bookmark on any name keeps it here.
                </p>
              </div>
            ) : (
              <>
                <KeptListActions names={favorites} />
                <Grid
                  names={favorites}
                  isFavorite={isFavorite}
                  copied={copied}
                  copyFailed={failed}
                  onOpen={setOpen}
                  onCopy={copy}
                  onFavorite={toggle}
                />
              </>
            )
          ) : error ? (
            <div className="surface mx-auto max-w-lg p-6 text-center">
              <p className="text-base text-ink-100">The names could not be generated.</p>
              <p className="mt-2 text-base leading-relaxed text-ink-300">{error}</p>
              <button
                type="button"
                onClick={() => retryOnFreshPage({ query: searched.current, refinements })}
                className="mt-5 rounded-lg border border-ink-700 px-4 py-2 text-base text-ink-200 transition-colors hover:border-ink-500 hover:text-ink-50"
              >
                Try again
              </button>
            </div>
          ) : busy && !result ? (
            <Loading count={Math.min(refinements.count, SKELETONS)} />
          ) : !result ? (
            <Introduction />
          ) : result.names.length === 0 ? (
            <NoResults notice={result.notice} />
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-base text-ink-300">
                  {count(result.names.length, 'name')} from {count(languages.length, 'tradition')}
                  {languages.length > 0 && (
                    <span className="hidden sm:inline">
                      {' '}— {languages.map(languageName).join(', ')}
                    </span>
                  )}
                </p>
                {result.notice && (
                  <Notice>{result.notice}</Notice>
                )}
              </div>

              <Grid
                names={result.names}
                isFavorite={isFavorite}
                copied={copied}
                copyFailed={failed}
                onOpen={setOpen}
                onCopy={copy}
                onFavorite={toggle}
              />

              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={more}
                  disabled={busy}
                  className="flex items-center gap-2 rounded-lg border border-ink-800 px-5 py-2.5 text-base text-ink-300 transition-colors hover:border-ink-600 hover:text-ink-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {busy ? 'Working' : 'More names'}
                </button>
              </div>
            </>
          )}
        </section>

        {/* ── the landing strip ─────────────────────────────────────────────
            On every view, below whatever the page is showing, so the links in the masthead
            always have somewhere to go and following one never costs a search. */}
        <div className="mt-16 sm:mt-20">
          <FeatureStrip />
          <WorkedExamples />
          <About />
        </div>
      </main>

      <Footer />

      {open && (
        <NameDetail
          name={open}
          favorite={isFavorite(open)}
          copied={copied === open.name}
          copyFailed={failed === open.name}
          onClose={() => setOpen(null)}
          onCopy={copy}
          onFavorite={() => toggle(open)}
        />
      )}
    </div>
  )
}

interface GridProps {
  names: GeneratedName[]
  isFavorite: (name: GeneratedName) => boolean
  copied: string | null
  copyFailed: string | null
  onOpen: (name: GeneratedName) => void
  onCopy: (text: string) => void
  onFavorite: (name: GeneratedName) => void
}

function Grid({ names, isFavorite, copied, copyFailed, onOpen, onCopy, onFavorite }: GridProps) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {names.map((name, index) => (
        <NameCard
          key={name.id}
          name={name}
          index={index}
          favorite={isFavorite(name)}
          copied={copied === name.name}
          copyFailed={copyFailed === name.name}
          onOpen={() => onOpen(name)}
          onCopy={() => onCopy(name.name)}
          onFavorite={() => onFavorite(name)}
        />
      ))}
    </ul>
  )
}
