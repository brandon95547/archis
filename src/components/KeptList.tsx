import { Check, Copy, Download } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GeneratedName } from '../types'
import { useCopy } from '../hooks/useCopy'
import { formatKeptList, keptListFilename } from '../lib/keptList'

interface Props {
  names: GeneratedName[]
}

const BUTTON =
  'flex min-h-11 items-center gap-2 rounded-lg border border-ink-800 px-4 py-2 text-base text-ink-300 transition-colors hover:border-ink-600 hover:text-ink-100'

/** Hand the browser a text file to save. Nothing leaves this machine. */
function downloadTextFile(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Give the browser a moment to start reading the file before its address is released.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * The whole kept list as one thing: a count, a way to copy it, and a way to save it.
 *
 * Kept names used to be trapped in one browser and copyable only one card at a time. Both
 * actions here take the same text — the list the app would show, with every meaning and
 * root — so copying and downloading can never disagree. Copy keeps the "Copied" tick the
 * cards use, on the button pressed, and says plainly when the browser refuses.
 */
export function KeptListActions({ names }: Props) {
  const { copy, copied, failed } = useCopy()
  const [saved, setSaved] = useState(false)
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current)
    },
    [],
  )

  const list = useMemo(() => formatKeptList(names), [names])
  const listCopied = copied === list
  const copyFailed = failed === list

  const download = () => {
    downloadTextFile(list, keptListFilename())
    setSaved(true)
    if (savedTimer.current) clearTimeout(savedTimer.current)
    savedTimer.current = setTimeout(() => setSaved(false), 1800)
  }

  const status = copyFailed
    ? 'Couldn’t copy the list. Try Download list instead.'
    : listCopied
      ? 'Kept list copied'
      : saved
        ? 'Kept list downloaded'
        : ''

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p className="text-base text-ink-300">
          {names.length} kept {names.length === 1 ? 'name' : 'names'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => copy(list)} className={BUTTON}>
            {listCopied ? (
              <Check className="h-4 w-4 text-brass-400" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            Copy list
          </button>
          <button type="button" onClick={download} className={BUTTON}>
            {saved ? (
              <Check className="h-4 w-4 text-brass-400" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            Download list
          </button>
        </div>
      </div>
      <p
        className={
          copyFailed ? 'mt-3 text-base leading-relaxed text-brass-200' : 'sr-only'
        }
        aria-live="polite"
      >
        {status}
      </p>
      <p className="mt-3 text-base leading-relaxed text-ink-300">
        The whole list as text, with each name’s meaning, roots and how it was formed — ready
        to send to someone.
      </p>
    </div>
  )
}
