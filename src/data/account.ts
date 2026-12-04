// Signing in with Google and keeping your plan in your account, using Supabase.
//
// Supabase's address and "publishable key" are public by design (safe in the browser). They come from
// GitHub repository variables at build time (see docs/deployment.md), never from a file in the repo.
// Without them, sign-in simply isn't offered and the app works as before, on this phone only.
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { PLAN_SAVED, readSavedPlan, savePlan, type Plan } from './planner'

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
    if (data.session) void syncPlan(data.session.user.id)
  })
  sb.auth.onAuthStateChange((event, session) => {
    set({ ready: true, user: toUser(session?.user) })
    if (event === 'SIGNED_IN' && session) void syncPlan(session.user.id)
  })
  // Every time the plan changes on this phone, keep a copy in your account too.
  window.addEventListener(PLAN_SAVED, () => {
    const sb2 = supabase()
    if (!sb2) return
    void sb2.auth.getUser().then(({ data }) => {
      const plan = readSavedPlan()
      if (data.user && plan) void uploadPlan(data.user.id, plan)
    })
  })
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

async function uploadPlan(userId: string, plan: Plan) {
  await supabase()
    ?.from('plans')
    .upsert({ user_id: userId, plan, updated_at: new Date().toISOString() })
}

/**
 * Right after signing in: the plan made on this phone goes into your account (so it carries over).
 * If this phone has none, the plan in your account comes down instead.
 */
async function syncPlan(userId: string) {
  const local = readSavedPlan()
  if (local) return uploadPlan(userId, local)
  const { data } = (await supabase()?.from('plans').select('plan').eq('user_id', userId).maybeSingle()) ?? {}
  const remote = (data as { plan?: Plan } | null)?.plan
  if (remote && Array.isArray(remote.days)) savePlan(remote, { quiet: true })
}

/** Only for tests: pretend to be signed in or out. */
export function setAccountForTests(next: Partial<Account>) {
  set(next)
}
