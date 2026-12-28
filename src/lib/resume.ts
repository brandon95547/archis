import type { Refinements } from '../types'

const STORAGE_KEY = 'archis.resume.v1'

interface Search {
  query: string
  refinements: Refinements
}

/**
 * Try a failed search again on a fresh page.
 *
 * A browser remembers a script it could not fetch for as long as the page is open, so
 * asking again on the same page fails even once the connection is back — or for good, if a
 * deploy has replaced the file. The search is left in this tab's own storage rather than
 * in the address, because Archis promises that what is typed is never sent anywhere.
 */
export function retryOnFreshPage(search: Search) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(search))
  } catch (cause) {
    // Storage is blocked. The reload still helps; the reader types the search again.
    console.warn(cause)
  }
  window.location.reload()
}

/** The search the last page left behind, once. */
export function takeResumed(): Search | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Search) : null
  } catch (cause) {
    console.warn(cause)
    return null
  }
}
