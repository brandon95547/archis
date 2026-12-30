# Archis

New names, built from ancient roots. A Skylanex product.

You type the ideas a name should carry — `wolf, night` — and Archis finds the words for
them across the old languages and forms a new word from them **the way their own language
forms words**: Greek *lyk-o-nyx*, Latin *lup-i-nox*, Old Norse *nátt-úlf*, Sindarin
*draug-fuin*. Click a name and it shows the roots, what each means, and the rule that
joined them.

**Every name is newly coined.** The roots are real dictionary entries; the names are not.
Nothing is presented as a historical word, every name is checked against the headwords of
every source, and the panel says exactly what was and was not checked. Roots from Tolkien's
invented languages are in the database too: always labeled as invented, never joined to
an ancient root.

## Running it

```bash
npm install
npm run dev
```

Nothing to configure. The name engine runs in the browser, and the root database is
already in the repository (`src/data/generated/`), so a build needs nothing but Node.

```bash
npx jiti scripts/battery.ts               # ~90 everyday searches through the real engine
npx jiti scripts/battery.ts --mix         # the same, with cross-language blending on
npx jiti scripts/battery.ts "wolf, night" # the names for one query, with their roots
```

The battery exits non-zero if a query goes unread or comes back with no names, if one root
keeps answering unrelated queries, if a language's rule or ending stops reproducing the
real word it is modelled on, if a worked example on the landing page is no longer what the
engine returns, if a word of a four-word search goes unanswered or the order of the words
changes the page, if the association fields are missing or are followed in the wrong
sense, or if "More names" repeats a name, miscounts what is on screen, or runs dry on a
search that should go on for hundreds. Run it after touching the reader, the engine or the
database.

```bash
npm run lint
npm test          # the text of the Kept list, built from real names
npm run build
```

## How a name is made

Four stages, one file each.

**1. Read the query** — `src/data/concepts.ts`
Every typed word is tried three ways, in this order:

1. *The word itself.* The database files each root under the plain English words of its
   gloss, so `wolf` finds lýkos, lupus, vṛ́ka and úlfr directly. About ten thousand
   meanings have roots.
2. *The hand-written vocabulary* — for words where what to reach for is a judgment.
   `software` has no ancient root; craft and tool do. Phrases are matched before single
   words, so `hidden knowledge` reads as concealment, not as two tags pulling apart.
3. *The thesaurus* in the database: what a word is a kind of, and what means the same.

A word that none of the three can read is reported on the page and contributes nothing.
**It is never answered with something else.** An earlier version fell back to a fixed set
of ideas — truth, knowledge, origin, light, memory — whenever it did not know a word, and
it knew about three hundred. `wolf`, `coffee shop` and `love` all returned the same nine
names about knowing, which from the outside is a search box that ignores you.

**The words of a search are equals, and each is its own source.** `piano, music,
education, teach` is four things asked for, not one subject with three modifiers. A name
answers any one of them or joins two; nothing requires a name — or a language — to
cover them all, and the order they are typed in changes nothing. A word no old language
has (`piano`) is read through its nearest kin (harp, lute, music) at the same weight as a
word that has roots of its own, and the page says what it was read as. A word that was
read and still appears in no name is named on the page too.

A query too thin to blend — one word, or two that mean much the same — widens along the
thesaurus at a lower weight, so the thing actually asked for still leads.

**Then the search goes outward, a ring at a time.** What was typed and its synonyms is a
small place: `music, piano, learn` reads as seven meanings, with roots in a dozen
languages, and used to end at 44 names. Every word also has a *field* — what it brings to
mind beyond what means the same — and the reader follows it:

| ring | what is in it | for `music` | weight |
|---|---|---|---|
| 0 | the word, and what stands in for it | music | 1 |
| 1 | what it leads to | melody, harmony, rhythm, sound, tone, song | about ⅔ |
| 2 | what those lead to | voice, echo, hymn, ballad, dance, peace | about ½ |
| 3 | and those | speech, word, calm, joy, verse | about ⅓ |

The field comes from two places. `ASSOCIATIONS` in `concepts.ts` is written by hand for
the words people name things after — moon → night, wolf → pack, harp → string — because
no dictionary records those. Everything else comes from the database: each shard carries,
for every word, the meanings WordNet and the dictionaries' own glosses tie it to
(`scripts/build_field.py`).

Three rules keep the rings *meaningful* rather than merely large:

- **Weights fall with every link**, so what is two links from the query can never outrank
  what is one, and each typed word's ring is capped at its strongest dozen or so.
- **A word reached by association is followed in the sense it was reached in.** String,
  reached from a harp, leads on to the fiddle and the chord — not to rope and twine,
  which is the other thing a string is. The database's links are stored grouped by sense,
  each group with the words that place it, and past the first ring a group is followed
  only if it ties back to what the typed word has already led to. What was *typed* is the
  user's in every sense and needs no tie.
- **A link must land on roots that mean it.** WordNet says a cub is first of all a
  greenhorn, so "learner" leads to "cub" — and every root filed under cub is a lion's or
  a bear's. The build reads the roots' own glosses and drops a link the roots do not
  carry. It also leaves out what is merely a kind of something sprawling (a machine's
  kinds are the calculator and the digger) and a thing's siblings when it has dozens.

The rings are fetched on demand — see *More names* below — and each typed word keeps its
own, so the page is still shared between the words and the order they were typed in still
changes nothing.

Two things about the house concepts (the `CONCEPTS` list) are worth knowing before adding
to the vocabulary. They read like ordinary English and are not: `order` is cosmic law —
ṛta, ma'at, dharma, dào — and `foundation` is entangled with truth, because two of the
hand-written roots carrying it (ʾemet, kittu) are truth roots in traditions where what is
firm and what is true are one word.

**2. Form the name** — `src/lib/formation.ts` *(the default)*
Two roots from **one** language, joined by that language's own rule; or one root with one
of that language's own name endings. Nothing is cut for sound and nothing is borrowed
across languages.

| language | how it joins two words | a real word made the same way |
|---|---|---|
| Ancient Greek | stem + **-o-** + word; the -o- drops before a vowel | *phil-ó-sophos* |
| Latin | stem + **-i-** + word | *agr-i-cola* |
| Sanskrit, Pali | stem + stem; vowels that meet merge (a + u → o) | *sūrya + udaya → sūryodaya* |
| Old English, Old Norse | bare stem straight onto the word | *Wulf-stān*, *Ás-garðr* |
| Gothic, Proto-Germanic | stem + **-a-** + word | *figgr-a-gulþ* |
| Proto-Celtic | stem + **-o-** + word | Gaulish *Dumn-o-rīx* |
| Old Persian | stem + **-a-** + word | *Arta-xšaça* |
| Hebrew | first noun in the construct state ("X of") | *bêt-leḥem* |
| Akkadian | construct state + genitive | *šar māti* |
| Sumerian | owner second, marked with -a(k) | *lugal kalam-ma* |
| Egyptian | one noun directly after another | *nb tꜣwy* |
| Ge'ez | first noun takes -a | *nəguśa nagaśt* |
| Quenya | stem + word; consonants assimilate (n + s → ss) | *elen + sar → Elessar* |
| Sindarin | second word's first consonant softens (c → g) | *mor + coth → Morgoth* |
| Khuzdul, Adûnaic, Black Speech | describing word first | *Kheled-zâram*, *Nazg-ûl* |

Single-root names use the language's own name elements, each with the real word it is
modelled on, and the detail panel quotes it. There are about ninety across the languages —
what something belongs to (Greek *-ikós*, Latin *-ānus*, Celtic *-ākos*), who descends
from it (Greek *-ídēs*, Old English *-ing*, Aramaic *Bar-*), who works with it (Greek
*hipp-eús*, Latin *argent-ārius*, Old English *bōc-ere*, Gothic *bōk-areis*), where it is
kept (Greek *hipp-ṓn*, Hebrew *Bêt-*, Egyptian *Per-*, Sumerian *É-*), what is born of it
or rich in it (Sanskrit *jala-ja*, *bhaga-vat*), its realm (Old English *cyning-dōm*), and
the openings of names and places (Hebrew *ʿÊn-*, *Migdal-*, Akkadian *Warad-*, Ge'ez
*Ḫayla-*, Quenya *-ndil*). Only an ending that fits is used: Latin *-ōsus* goes on a
consonant stem, Sanskrit *-vat* after *a* and *-mat* after *i* and *u*.

The rules that keep this honest:

- **A language with no rule here forms no names.** Old Irish compounds lose vowels by
  rules this code does not model; Proto-Indo-European and Primitive Elvish roots cannot
  be said as cited. They stay in the database and are used only in blends.
- **A join the rule does not cover returns nothing.** Quenya allows only certain
  consonant clusters; a compound that would produce another is not Quenya and is dropped.
- **Nouns and adjectives only.** A verb needs its own derivation before it can sit in a
  compound — Latin *victor* is built on *vict-*, not *vincere* — and that is not guessed.
- **Each root is used in the form the rule calls for.** The database stores, beside the
  citation form, the *combining stem* (Greek *nykt-*, Latin *noct-*, Hebrew construct
  *bêt*) and the *whole word* (*nyx*, *nox*, *bayit*). The panel shows which went in.
- **The reading is literal.** "Night-wolf", "King of the land", "Son of the wolf" — the
  glosses of the parts in the order the grammar puts them, and nothing added.

**3. Or blend** — `src/lib/blend.ts` *(only with Languages → Mixed)*
The original engine: two roots from two different languages, cut and fused by sound. No
language ever made a word this way, so it is something the user asks for. Every join
trims a root back to the part that carries it, spends one vowel where two would collide,
or opens a cluster that cannot be said. An invented-language root is never blended with
an ancient one. The pool is capped at three roots per language, six per family and forty
in all — every root is tried against every other, so its size is squared in the time a
search takes — which is also what stops Greek and Latin from answering every query between
them. The caps rise as the search widens.

**4. Judge** — `src/lib/score.ts` and `src/services/localNameService.ts`
Rejection and ranking are separate. A hard rule written as a heavy penalty is eventually
outweighed by something else and ships the name anyway.

Rejected outright, in either mode: a root flagged in the audit; a name that is already a
headword in any source (see *Names that already exist*); brand lookalikes; unfortunate
substrings; fewer than two syllables or more than four; crowded consonants; too few or too
many vowels; two roots that mean the same thing; and anything that does not sound good
enough to show. That bar rises with distance: a name on the typed word itself may be
merely sound, and one reached three links out has to earn its place by being good to say.
**A weak name is left out rather than shown** — a thin search can come back with four
names instead of nine, and the page says so.

Ranked on how the name is said and kept, and on how well it answers:

- *Pronunciation* — consonants that crowd, and spellings a reader has to stop and work
  out (a syllable closing on "h", a word opening on "mn"). `stumbles` in
  `src/lib/phonology.ts`.
- *Elegance* — the balance of vowels to consonants, how the name lands, and the requested
  sound and era.
- *Memorability* — the requested length, three syllables over four, and a cost for every
  letter past nine.
- *Relevance* — the **average** strength of the roots, not their sum, plus whether a
  second dictionary confirms them. A name on one root that means exactly what was typed
  is as relevant as a compound of two; ranking by the sum is what used to put every
  thirteen-letter compound above every good short name.

The page is then built one name at a time (`spread` in `localNameService.ts`). The typed
words take turns, least-heard first, so each gets its share; and a name's score is
marked down for what the page already has — the same language, root, meaning, ending or
reading. Those are prices, not limits, so a search only two languages can answer still
fills. The invented languages come last, together.

**More names.** A search is not a fixed number of results. It comes back 250 names at a
time (*Results* sets it to 100, 250 or 500), and "More names" brings as many again, never
repeating one, until the search says it is done. Everything a search makes at its current
reach is worked out once, ranked, and remembered. A batch is built a page of nine at a
time, because that is the size `spread` can balance — the typed words taking turns, no
language or ending leaned on twice — so a batch is simply the pages a person would have
turned, in order. It starts with what was typed. When the names left have thinned to
less than a page within sixteen points of the best, the next ring is fetched and its names
join the ranking — so the first pages are the names nearest the search, a better-sounding
name one link out is not kept waiting behind hundreds of also-rans, and the page says what
it is now drawing on ("Also drawing on what those lead to: melody, song, voice…"). Each
ring also lets a language build on more of its roots — 12, then 14, 22 and 30 — where it
used to be eight at any distance, which with two roots per meaning was the rest of why a
search ended at forty. `music, piano, learn` now runs to several thousand names in
seventeen languages before it says it is done.

The languages above the grid are counted from every name on screen
(`src/lib/traditions.ts`), and when a search does have nothing left the page says so
rather than reporting a failure.

## Invented languages

The database includes roots from Tolkien's languages — Primitive Elvish, Quenya,
Sindarin, Telerin, Adûnaic, Khuzdul, Black Speech and Westron — taken from
[Eldamo](https://eldamo.org). Three rules keep that honest:

- **Tolkien's own words only.** Eldamo also records fan coinages and forms Tolkien struck
  out; the build drops both.
- **Always labeled.** These languages have the provenance `constructed`, and the detail
  panel badges every such root *Invented language*. They are never listed as ancient.
- **Roots, not words.** A name may be built from an Elvish root; it may not *be* an
  existing Elvish word, name or place. Every form Eldamo records — Tolkien's names of
  people and places included — is on the list a coined name is checked against.
- **Never mixed with a real language.** An Elvish name is built from Elvish roots by
  Elvish rules. Even with blending on, an invented root is not fused to an ancient one.
- **Tolkien's rules.** Quenya's cluster limits and assimilations, Sindarin's soft
  mutation of a compound's second element, and the name endings he used (-ndil, -ion,
  -iel, -wen) are what `src/lib/formation.ts` applies. Primitive Elvish roots are not
  turned into Quenya or Sindarin words: that takes sound laws this code does not have.

Separately, the lexicon has a handful of **euphonic endings** — `-iel`, `-ael`, `-eth`,
`-yr` — syllable shapes that carry no meaning at all. They may only close a name, never
lead one, and never meet each other, so a name is never built from sound alone. The
detail panel labels them *Sound only*.

## The root database

`src/data/generated/` is written by `scripts/build_roots.py` and committed, so deploying
needs none of what follows. To rebuild it:

```bash
data-src/fetch.sh                                   # once — about 2.5 GB of dumps
python3 -m venv data-src/venv
data-src/venv/bin/pip install nltk wordfreq
data-src/venv/bin/python scripts/build_roots.py     # --refresh after a new fetch
data-src/venv/bin/python scripts/build_field.py     # always after build_roots: the fields
```

`build_field.py` needs none of the dumps — only the shards and WordNet, which nltk
fetches into `data-src/nltk_data` on first use — so the association fields can be rebuilt
on their own. `build_field.py music wolf` prints the fields of those words and writes
nothing.

**Sources and licenses.** These are shown on the page (About → Sources) because the
licenses require it:

| source | what it gives | license |
|---|---|---|
| [Wiktionary](https://en.wiktionary.org), via the [kaikki.org](https://kaikki.org) extracts | the ancient and reconstructed languages | CC BY-SA 4.0 |
| Strong's Hebrew dictionary ([openscriptures/strongs](https://github.com/openscriptures/strongs)) | Biblical Hebrew and Biblical Aramaic | public domain |
| [Eldamo](https://eldamo.org), Paul Strack | Tolkien's languages | CC BY 4.0 |
| [WordNet](https://wordnet.princeton.edu), Princeton University | the English thesaurus | WordNet license |

CC BY-SA is share-alike: the generated database in `src/data/generated/` is a derivative
of Wiktionary and stays under CC BY-SA 4.0 whatever the rest of the code is licensed as.

**Checked against, not shipped.** `scripts/verify_roots.py` confirms entries against a
second dictionary per language — Liddell–Scott–Jones and Strong's for Greek, Lewis & Short
and Whitaker's Words for Latin, Monier-Williams for Sanskrit, the PTS and New Concise
dictionaries for Pali, Bosworth–Toller for Old English, Zoëga and Cleasby–Vigfusson for
Old Norse, Wright's glossary for Gothic, Brown–Driver–Briggs for Hebrew, SEDRA for Syriac,
ePSD2 for Sumerian, the ORACC glossaries for Akkadian and the Thesaurus Linguae Aegyptiae
for Egyptian. Their URLs and licenses are in that file's header. None of their text is in
the app or the repository; two of them (PTS, SEDRA) are licensed for non-commercial use,
which reading them on the build machine to check a headword is and shipping them would
not be. Old Irish, Ge'ez, Hittite and Old Persian have no second source and are all
*unconfirmed*; the reconstructed languages are checked against their own attested
descendants.

**What gets in.** A dictionary entry becomes a root only when one of its first two senses
comes down to a plain English word people actually type (that word is how a query finds
it), its stem can be said, and its meaning is one a name can stand on. Each sense is its
own entry with its own gloss, so a name built on a word's second sense says the second
sense. Modern coinages in old languages are dropped — Wiktionary has a Sanskrit word for
coffee — as are obscenities and any word whose leading sense is one. Each language keeps
at most two roots per meaning, the better-attested first.

**The audit.** Every entry carries one of three marks, shown in the detail panel:

- *verified* — a second, independent source has the same word with an agreeing meaning
  (`scripts/verify_roots.py` lists the second sources); for Tolkien's languages, Eldamo
  cites the page he wrote it on.
- *unconfirmed* — one source, nothing against it, nothing to check it against.
- *flagged* — the source itself hedges the meaning, or marks the word rare or uncertain,
  or the meaning is only the word's third sense, or a second source has the word and its
  meaning could not be matched to ours, or (Tolkien) the form is an editor's
  reconstruction or has no citation. Flagged entries stay in the database, are never used
  to build a name, and are listed with the reason in `audit/flagged-roots.tsv`.

A flag is a reason to look, not a verdict. The second-source match is by shared words and
synonyms, so "shrill" against "loud-sounding" is flagged alongside real errors; the list
is there so a person can clear the first kind and fix the second.

The build prints the tally per language, and the About section shows the totals.

**Names that already exist.** A compound built by a language's own rules is sometimes a
word that language already had — *lyk-ánthrōpos*, *Mor-dor*. `src/data/generated/attested.bin`
is a Bloom filter over every headword in every source (about 150,000, Tolkien's names of
people and places included), and a name found in it is dropped. It knows headwords only:
an inflected form, or a word no source here records, is not caught, and the detail panel
says so instead of claiming a name has never been used.

**How it is stored.** One file would be ten megabytes to download before the first name.
The database is cut into 512 shards by a hash of the English word, each shard its own
fingerprinted file — its roots, its thesaurus and its association fields — and a search
fetches only the few that hold the words it used: under ten for a first page, a few dozen
more each time it widens by a ring.

**What is not in it.** Avestan, Phoenician and Proto-Semitic have no machine-readable
dump at the source used, so those three still have only their hand-written roots, which
are used in blends only. Classical Chinese likewise. No fictional language other than
Tolkien's is included: each needs an openly licensed lexicon first.

## Kept names

The Kept list lives in the browser's `localStorage` (`archis.favorites.v1`). Each entry is
the whole name, not its id, so a kept name survives a change to the engine.

The Kept view gives the whole list a way out of that one browser: **Copy list** and
**Download list**, both built from `formatKeptList` in `src/lib/keptList.ts`. It is a
plain-text page — each name's pronunciation, meaning, roots, how it was formed and any
close spellings — so it can be pasted into a message or saved as
`archis-kept-names-YYYY-MM-DD.txt` and opened anywhere. Both actions use the same text,
so the two can never disagree.

## The service seam

The UI only ever sees `NameService`:

```ts
interface NameService {
  readonly id: string
  generate(request: GenerationRequest): Promise<GenerationResult>
}
```

`LocalNameService` is the default and the reference implementation — a remote engine has to
produce the same shapes, and this is what those shapes look like filled in.

`DeepSeekNameService` posts to **your** backend, not to DeepSeek. A key in a `VITE_`
variable is compiled into the bundle and served to every visitor, so there is no version of
"call DeepSeek from the browser" that is not publishing the key. The route holds
`DEEPSEEK_API_KEY` server-side and forwards to `api.deepseek.com/chat/completions`. The
prompt lives in `src/services/deepseekNameService.ts`, next to the local engine that
enforces the same rules in code, so the two cannot drift.

Switch with `VITE_ARCHIS_ENGINE=deepseek`. Nothing else changes.

## Stack

React 19 · TypeScript · Vite · Tailwind v4 · lucide-react. No state library, no router, no
component framework — the app is one screen and a modal.
