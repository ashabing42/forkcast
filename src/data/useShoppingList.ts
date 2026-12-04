// The shopping list and everything you've done to it (ticks, answers, extras), shared by the
// list and shopping mode. Every change is saved on the phone straight away.
import { useState } from 'react'
import { food } from './foods'
import type { Plan } from './planner'
import {
  buildShoppingList,
  loadListState,
  planRecipe,
  saveListState,
  whereItGoes,
  type Answer,
  type Extra,
  type ListLine,
  type ListState,
} from './shoppingList'

export function useShoppingList(plan: Plan) {
  const [lines] = useState(() => buildShoppingList(plan, planRecipe))
  const [state, setState] = useState(() => loadListState(plan))

  const update = (change: (s: ListState) => ListState) => {
    setState((s) => {
      const next = change(s)
      saveListState(next)
      return next
    })
  }

  const place = (line: ListLine) => whereItGoes(line, state.answers[line.key])
  const isTicked = (key: string) => state.ticked.includes(key)

  return {
    state,
    toAsk: lines.filter((l) => place(l) === 'ask'),
    toBuy: lines.filter((l) => place(l) === 'buy'),
    atHome: lines.filter((l) => place(l) === 'have'),
    isTicked,
    toggle: (key: string) =>
      update((s) => ({ ...s, ticked: s.ticked.includes(key) ? s.ticked.filter((k) => k !== key) : [...s.ticked, key] })),
    answer: (keys: string[], a: Answer) =>
      update((s) => ({ ...s, answers: { ...s.answers, ...Object.fromEntries(keys.map((k) => [k, a])) } })),
    addExtra: (name: string) => update((s) => ({ ...s, extras: [...s.extras, { key: `extra|${Date.now()}`, name }] })),
    removeExtra: (key: string) =>
      update((s) => ({ ...s, extras: s.extras.filter((x) => x.key !== key), ticked: s.ticked.filter((k) => k !== key) })),
  }
}

/** Your own extras, filed in the part of the shop they belong to ("milk" goes with dairy). */
export function extraSection(extra: Extra) {
  return food(extra.name).section
}
