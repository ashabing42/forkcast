import { useSyncExternalStore } from 'react'

function subscribe(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

/** false when the phone has no signal. Screens re-draw when it comes and goes. */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
}

/** What to say on the list and in the shop when there's no signal. Your ticks are safe either way. */
export const offlineText =
  "No signal. Keep ticking: your list is saved on your phone and catches up when you're back online."
