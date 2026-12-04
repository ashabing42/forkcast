// Which of our sample (starter) recipes you've deleted from My recipes. Kept on this phone.
// Deleting only hides a sample recipe: it can always come back.
import { useSyncExternalStore } from 'react'

const KEY = 'forkcast:deleted-samples'
const CHANGED = 'forkcast:deleted-samples-changed'

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

let last: { raw: string | null; slugs: string[] } = { raw: null, slugs: [] }

/** The slugs of the sample recipes you've deleted. */
export function deletedSamples(): string[] {
  let raw: string | null = null
  try {
    raw = storage()?.getItem(KEY) ?? null
  } catch {
    raw = null
  }
  if (raw !== last.raw) {
    let slugs: string[] = []
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : []
      slugs = Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : []
    } catch {
      slugs = []
    }
    last = { raw, slugs }
  }
  return last.slugs
}

function save(slugs: string[]) {
  try {
    storage()?.setItem(KEY, JSON.stringify(slugs))
  } catch {
    // Storage switched off: nothing is deleted.
  }
  window.dispatchEvent(new Event(CHANGED))
}

export function deleteSample(slug: string) {
  const now = deletedSamples()
  if (!now.includes(slug)) save([...now, slug])
}

export function restoreSample(slug: string) {
  save(deletedSamples().filter((s) => s !== slug))
}

export function restoreAllSamples() {
  save([])
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(CHANGED, listener)
    window.removeEventListener('storage', listener)
  }
}

/** The deleted sample recipes. Screens re-draw when it changes. */
export function useDeletedSamples(): string[] {
  return useSyncExternalStore(subscribe, deletedSamples)
}
