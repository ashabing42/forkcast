// Things saved on the phone that a signed-in account keeps a copy of too: the pantry, the shopping
// list (ticks, answers, extras), cooking progress, your getting-started answers, the sample recipes
// you deleted and the recipes you added. The phone copy always comes first, so the list
// works without signal in the shop; the account copy catches up when there's a connection (account.ts).
//
// Each one remembers when it last changed on this phone, so when two phones disagree the newest wins.

/** The things kept in the account, and where each lives on the phone. */
export const savedThings = {
  pantry: 'forkcast:pantry',
  list: 'forkcast:list',
  cooking: 'forkcast:cooking',
  cooked: 'forkcast:cooked',
  preferences: 'forkcast:preferences',
  samples: 'forkcast:deleted-samples',
  recipes: 'forkcast:my-recipes',
} as const

export type SavedThing = keyof typeof savedThings

/** Announced when something changes on this phone, so the account can keep a copy. */
export const SAVED_ON_PHONE = 'forkcast:saved-on-phone'

/** Announced when a newer copy came down from the account, so open screens can show it. */
export const CAME_FROM_ACCOUNT = 'forkcast:came-from-account'

const changedKey = (thing: SavedThing) => `forkcast:changed:${thing}`

/** Call after saving something on the phone. */
export function changedOnPhone(thing: SavedThing) {
  try {
    window.localStorage.setItem(changedKey(thing), String(Date.now()))
  } catch {
    // Storage switched off: nothing was saved on the phone either.
  }
  window.dispatchEvent(new CustomEvent(SAVED_ON_PHONE, { detail: thing }))
}

/** When it last changed on this phone (milliseconds), or 0 if we don't know. */
export function lastChanged(thing: SavedThing): number {
  try {
    return Number(window.localStorage.getItem(changedKey(thing))) || 0
  } catch {
    return 0
  }
}

/** What's on the phone, ready to send. null when nothing is saved. */
export function readFromPhone(thing: SavedThing): unknown {
  try {
    const raw = window.localStorage.getItem(savedThings[thing])
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

/** Puts the account's copy on the phone, without announcing it as a change made here. */
export function writeFromAccount(thing: SavedThing, data: unknown, changedAt: number) {
  try {
    if (data === null || data === undefined) window.localStorage.removeItem(savedThings[thing])
    else window.localStorage.setItem(savedThings[thing], JSON.stringify(data))
    window.localStorage.setItem(changedKey(thing), String(changedAt))
  } catch {
    return
  }
  window.dispatchEvent(new CustomEvent(CAME_FROM_ACCOUNT, { detail: thing }))
}

/** Remember when it was sent, so an old copy on the phone with no date isn't sent twice. */
export function markSent(thing: SavedThing, changedAt: number) {
  try {
    window.localStorage.setItem(changedKey(thing), String(changedAt))
  } catch {
    // Not remembered; it'll just be compared again next time.
  }
}
