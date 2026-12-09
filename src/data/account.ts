// Signing in with Google and keeping your plan in your account, using Supabase.
//
// Supabase's address and "publishable key" are public by design (safe in the browser). They come from
// GitHub repository variables at build time (see docs/deployment.md), never from a file in the repo.
// Without them, sign-in simply isn't offered and the app works as before, on this phone only.
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { PLAN_SAVED, planChangedAt, readSavedPlan, savePlan, type Plan } from './planner'
import {
  lastChanged,
  markSent,
  readFromPhone,
  SAVED_ON_PHONE,
  savedThings,
  writeFromAccount,
  type SavedThing,
} from './saved'

const url = projectAddress(import.meta.env.VITE_SUPABASE_URL as string | undefined)
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || undefined

/**
 * Supabase needs just the project's address, like https://abc.supabase.co. The dashboard also shows longer
 * addresses (ending in /rest/v1/ and so on); if one of those was pasted in, sign-in breaks with
 * "No API key found in request". So keep only the start of the address, and ignore anything that isn't one.
 */
export function projectAddress(raw: string | undefined): string | undefined {
  if (!raw?.trim()) return undefined
  try {
    const { protocol, origin } = new URL(raw.trim())
    return protocol === 'https:' || protocol === 'http:' ? origin : undefined
  } catch {
    return undefined
  }
}

let client: SupabaseClient | null = null
function supabase(): SupabaseClient | null {
  if (!url || !key) return null
  client ??= createClient(url, key)
  return client
}

export type Account = {
  /** False until Supabase is set up for this copy of the app. Then nothing asks you to sign in. */
  available: boolean
  /** False until we know whether you're signed in, so screens don't flash a sign-in card. */
  ready: boolean
  user: { name: string; email: string } | null
}

let state: Account = { available: supabase() !== null, ready: supabase() === null, user: null }
const listeners = new Set<() => void>()

function set(next: Partial<Account>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

function toUser(u: User | null | undefined): Account['user'] {
  if (!u) return null
  const meta = u.user_metadata as { full_name?: string; name?: string } | undefined
  return { name: meta?.full_name ?? meta?.name ?? u.email ?? 'You', email: u.email ?? '' }
}

let started = false
function start() {
  const sb = supabase()
  if (started || !sb) return
  started = true
  sb.auth.getSession().then(({ data }) => {
    set({ ready: true, user: toUser(data.session?.user) })
    if (data.session) {
      void syncPlan(sb, data.session.user.id)
      void syncSaved(sb, data.session.user.id)
    }
  })
  sb.auth.onAuthStateChange((event, session) => {
    set({ ready: true, user: toUser(session?.user) })
    if (event === 'SIGNED_IN' && session) {
      void syncPlan(sb, session.user.id)
      void syncSaved(sb, session.user.id)
    }
  })
  // Every time the plan changes on this phone, keep a copy in your account too.
  window.addEventListener(PLAN_SAVED, () => {
    const sb2 = supabase()
    if (!sb2) return
    void sb2.auth.getUser().then(({ data }) => {
      const plan = readSavedPlan()
      if (data.user && plan) void uploadPlan(sb2, data.user.id, plan, planChangedAt() || Date.now())
    })
  })
  // The pantry, list and cooking: send a copy a moment after each change (one send for a quick run of ticks).
  const waiting = new Map<SavedThing, ReturnType<typeof setTimeout>>()
  window.addEventListener(SAVED_ON_PHONE, (e) => {
    const thing = (e as CustomEvent<SavedThing>).detail
    clearTimeout(waiting.get(thing))
    waiting.set(
      thing,
      setTimeout(() => {
        waiting.delete(thing)
        void signedInId(sb).then((id) => {
          if (id) void sendSaved(sb, id, thing)
        })
      }, 1000),
    )
  })
  // Back from no signal, or back in the app after a while: catch up both ways.
  const catchUp = () => void signedInId(sb).then((id) => {
      if (id) {
        void syncPlan(sb, id)
        void syncSaved(sb, id)
      }
    })
  window.addEventListener('online', catchUp)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') catchUp()
  })
}

/** Who's signed in on this phone, without asking the internet. */
async function signedInId(sb: SupabaseClient): Promise<string | null> {
  const { data } = await sb.auth.getSession()
  return data.session?.user.id ?? null
}

function subscribe(listener: () => void) {
  start()
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Who's signed in, if anyone. Screens re-draw when it changes. */
export function useAccount(): Account {
  return useSyncExternalStore(subscribe, () => state)
}

/** Opens Google's sign-in, then comes back to the same screen. */
export async function signIn() {
  const sb = supabase()
  if (!sb) return
  const back = window.location.origin + window.location.pathname
  await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } })
}

export async function signOut() {
  await supabase()?.auth.signOut()
}

async function uploadPlan(sb: SavedTable, userId: string, plan: Plan, changedAt: number) {
  try {
    await sb.from('plans').upsert({ user_id: userId, plan, updated_at: new Date(changedAt).toISOString() })
  } catch {
    // No signal: it goes up next time.
  }
}

let syncingPlan: Promise<void> | null = null

/**
 * Brings the plan on this phone and the one in your account level: whichever changed last wins, so
 * opening the app on an old phone never replaces a newer plan made on another. A sample plan from
 * getting started never replaces a plan already in your account. If the account can't be reached,
 * nothing is changed either way.
 */
export function syncPlan(sb: SavedTable, userId: string): Promise<void> {
  syncingPlan ??= (async () => {
    try {
      const local = readSavedPlan()
      const localAt = local && !local.sample ? planChangedAt() : 0
      const { data, error } = await sb.from('plans').select('plan, updated_at').eq('user_id', userId).maybeSingle()
      if (error) return
      const row = data as { plan?: Plan; updated_at?: string } | null
      const remote = row?.plan && Array.isArray(row.plan.days) && row.plan.days.length ? row.plan : null
      const remoteAt = Date.parse(row?.updated_at ?? '') || 0
      if (remote && (!local || remoteAt > localAt)) {
        savePlan(remote, { quiet: true, changedAt: remoteAt })
        // Screens draw the plan from the phone: tell them to look again.
        set({})
      } else if (local && (!remote || localAt > remoteAt)) {
        await uploadPlan(sb, userId, local, localAt || Date.now())
      }
    } catch {
      // No signal. Try again when it's back.
    } finally {
      syncingPlan = null
    }
  })()
  return syncingPlan
}

// --- The pantry, the shopping list and cooking ----------------------------------------------------

/** The bits of Supabase used here, so tests can stand in for it. */
type SavedTable = Pick<SupabaseClient, 'from'>

type SavedRow = { name: string; data: unknown; updated_at: string }

/**
 * Sends this phone's copy to your account. If there's no signal, or the table isn't set up yet,
 * nothing happens: the phone still has it, and it's sent next time (syncSaved).
 */
async function sendSaved(sb: SavedTable, userId: string, thing: SavedThing) {
  const changedAt = lastChanged(thing) || Date.now()
  try {
    const { error } = await sb
      .from('saved_data')
      .upsert({ user_id: userId, name: thing, data: readFromPhone(thing), updated_at: new Date(changedAt).toISOString() })
    if (!error) markSent(thing, changedAt)
  } catch {
    // No signal. The phone still has it.
  }
}

let syncing: Promise<void> | null = null

/**
 * Brings the phone and your account level, for each of the pantry, list and cooking:
 * whichever changed last wins. So a new phone gets your pantry, and ticks made in the shop without
 * signal go up when the signal comes back. Does nothing if the table isn't set up yet.
 */
export function syncSaved(sb: SavedTable, userId: string): Promise<void> {
  syncing ??= (async () => {
    try {
      const { data, error } = await sb.from('saved_data').select('name, data, updated_at').eq('user_id', userId)
      if (error || !Array.isArray(data)) return
      const rows = new Map((data as SavedRow[]).map((r) => [r.name, r]))
      for (const thing of Object.keys(savedThings) as SavedThing[]) {
        const row = rows.get(thing)
        const remoteAt = row ? Date.parse(row.updated_at) || 0 : 0
        const localAt = lastChanged(thing)
        if (row && remoteAt > localAt) writeFromAccount(thing, row.data, remoteAt)
        else if (localAt > remoteAt || (!row && readFromPhone(thing) !== null)) await sendSaved(sb, userId, thing)
      }
    } catch {
      // No signal. Try again when it's back.
    } finally {
      syncing = null
    }
  })()
  return syncing
}

/** Only for tests: pretend to be signed in or out. */
export function setAccountForTests(next: Partial<Account>) {
  set(next)
}
