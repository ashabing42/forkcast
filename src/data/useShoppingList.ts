// The shopping list and everything you've done to it (ticks, answers, extras), shared by the
// list and shopping mode. Every change is saved on the phone straight away.
// The pantry decides what's left off (PRD 3.4, "Pantry rules"), and ticking cupboard food puts it
// back in the pantry, so next week's list knows you have it.
import { useEffect, useMemo, useState } from 'react'
import { food, foodKey } from './foods'
import { haveIt, pantryKey, readPantry, restore, runOut, usePantry, wantedFromPantry } from './pantry'
import { onlineStatus, useOnlineVersion, type OnlineStatus } from './onlineRecipes'
import { recipeIdsIn, type Plan } from './planner'
import { CAME_FROM_ACCOUNT } from './saved'
import {
  buildShoppingList,
  checkDetail,
  keepLines,
  keptLines,
  listId,
  loadListState,
  pantryAmountNote,
  pantryLine,
  planRecipe,
  saveListState,
  whereItGoes,
  type Answer,
  type Extra,
  type ListLine,
  type ListState,
} from './shoppingList'

export function useShoppingList(plan: Plan) {
  // Spoonacular recipes arrive a moment after the list opens (they're only kept for an hour), so the
  // list is worked out again when they do. Once it's complete it's kept on the phone, so it still
  // works in the shop without signal.
  const version = useOnlineVersion()
  const ids = recipeIdsIn(plan).join(',')
  const status: OnlineStatus = onlineStatus(ids.split(','))
  const list = listId(plan)
  const { planLines, waiting } = useMemo(() => {
    const built = buildShoppingList(plan, planRecipe)
    if (status === 'ready') {
      keepLines(plan, ids, built)
      return { planLines: built, waiting: null }
    }
    const kept = keptLines(plan, ids)
    return kept ? { planLines: kept, waiting: null } : { planLines: built, waiting: status }
    // The plan is read from the phone on every screen draw; it only matters when its recipes change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ids, list, status])
  const [state, setState] = useState(() => loadListState(plan))
  const pantry = usePantry()

  // A newer list came down from your account (ticked on another phone): show that one.
  useEffect(() => {
    const reload = (e: Event) => {
      if ((e as CustomEvent).detail === 'list') setState(loadListState(plan))
    }
    window.addEventListener(CAME_FROM_ACCOUNT, reload)
    return () => window.removeEventListener(CAME_FROM_ACCOUNT, reload)
  }, [plan])

  const update = (change: (s: ListState) => ListState) => {
    setState((s) => {
      const next = change(s)
      saveListState(next)
      return next
    })
  }

  const isTicked = (key: string) => state.ticked.includes(key)

  // Keep stocked things that have run out, and Run out things you asked to buy anyway, go on the
  // list too, unless the plan already needs them. Once ticked they stay, even though the pantry
  // now says you have them.
  const inPlan = new Set(planLines.map((l) => l.food))
  const wanted = wantedFromPantry(pantry).map(pantryLine)
  const keptTicked = Object.entries(state.restocked)
    .filter(([key]) => key.startsWith('pantry|') && isTicked(key))
    .map(([key, { name }]) => pantryLine({ key: key.slice(7), name, status: 'out', keepStocked: false, onList: true }))
  const fromPantry = [...new Map([...keptTicked, ...wanted].map((l) => [l.key, l])).values()].filter((l) => !inPlan.has(l.food))
  const lines = [...planLines, ...fromPantry]

  const place = (line: ListLine) => whereItGoes(line, state.answers[line.key], pantry[pantryKey(line.food)], isTicked(line.key))

  /** Ticking cupboard food (or anything the pantry knows) puts it back in the pantry. Unticking undoes that. */
  const toggle = (key: string) => {
    const line = lines.find((l) => l.key === key)
    const extra = state.extras.find((x) => x.key === key)
    const name = line?.food ?? (extra ? foodKey(extra.name) : null)
    const ticking = !state.ticked.includes(key)
    const known = name ? readPantry()[pantryKey(name)] : undefined
    const restocks = !!name && (known !== undefined || (line?.cupboard ?? false))

    update((s) => {
      const ticked = ticking ? [...s.ticked, key] : s.ticked.filter((k) => k !== key)
      const restocked = { ...s.restocked }
      if (ticking && restocks && name) restocked[key] = { name: line?.name ?? extra?.name ?? name, before: known ?? null }
      if (!ticking) delete restocked[key]
      return { ...s, ticked, restocked }
    })

    if (ticking && restocks && name) haveIt(known?.name ?? name)
    if (!ticking && name && state.restocked[key]) restore(pantryKey(name), state.restocked[key].before)
  }

  return {
    /** Recipes still on their way ('loading'), or why they couldn't come. null once the list is complete. */
    waiting,
    state,
    toAsk: lines.filter((l) => place(l) === 'ask'),
    /**
     * "Double-check your pantry goods": in your pantry, so not on the list. Once you say Enough,
     * it leaves this section too (it's in the pantry, so there's nothing to buy).
     */
    toCheck: lines.filter((l) => place(l) === 'check' && state.answers[l.key] !== 'have'),
    toBuy: lines.filter((l) => place(l) === 'buy'),
    /** "In your pantry: about 500 g · This plan needs 300 g" */
    checkDetail: (line: ListLine) => checkDetail(line, pantry[pantryKey(line.food)]),
    /** "You marked this as run out", for lines on the list because the pantry says so. */
    pantryNote: (line: ListLine) => {
      if (isTicked(line.key) || !line.recipes.length) return undefined
      const item = pantry[pantryKey(line.food)]
      if (item?.status === 'out') return 'You marked this as ran out'
      return pantryAmountNote(item)
    },
    isTicked,
    toggle,
    /** "Have it": it goes in the pantry, and off the list. Gives back a way to undo it. */
    haveIt: (items: ListLine[]) => {
      const before = items.map((l) => [pantryKey(l.food), readPantry()[pantryKey(l.food)] ?? null] as const)
      haveIt(...items.map((l) => l.food))
      return () => before.forEach(([key, item]) => restore(key, item))
    },
    /** "I'm actually out": the pantry was wrong. Marks it Ran out, which puts it on the list. */
    actuallyOut: (line: ListLine) => runOut(line.food),
    answer: (keys: string[], a: Answer) =>
      update((s) => ({ ...s, answers: { ...s.answers, ...Object.fromEntries(keys.map((k) => [k, a])) } })),
    /** Forgets your answer, for Undo after "Enough". */
    clearAnswer: (keys: string[]) =>
      update((s) => ({ ...s, answers: Object.fromEntries(Object.entries(s.answers).filter(([k]) => !keys.includes(k))) })),
    addExtra: (name: string) => update((s) => ({ ...s, extras: [...s.extras, { key: `extra|${Date.now()}`, name }] })),
    /** Takes one of your extras off. Returns a function that puts it back, ticked or not (for Undo). */
    removeExtra: (key: string) => {
      const gone = state.extras.find((x) => x.key === key)
      const wasTicked = state.ticked.includes(key)
      update((s) => ({ ...s, extras: s.extras.filter((x) => x.key !== key), ticked: s.ticked.filter((k) => k !== key) }))
      return () => {
        if (!gone) return
        update((s) => ({
          ...s,
          extras: s.extras.some((x) => x.key === key) ? s.extras : [...s.extras, gone],
          ticked: wasTicked && !s.ticked.includes(key) ? [...s.ticked, key] : s.ticked,
        }))
      }
    },
  }
}

/** Your own extras, filed in the part of the shop they belong to ("milk" goes with dairy). */
export function extraSection(extra: Extra) {
  return food(extra.name).section
}
