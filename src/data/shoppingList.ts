// The shopping list: every ingredient in the plan, added together, in grams or millilitres where
// that makes sense, and grouped by part of the shop. See PRD 3.4 and the edge cases in section 4.
//
// What's at home decides what's left off: the pantry answers first, and the list only asks about
// cupboard food the pantry doesn't know yet. See `whereItGoes` and PRD 3.4, "Pantry rules".
import { cupboardSections, food, foodKey, plural, shopSections, type ShopSection } from './foods'
import { amountInWords, type PantryAmount, type PantryItem } from './pantry'
import { recipeById, type Plan } from './planner'
import { loadPreferences } from './preferences'
import { changedOnPhone, savedThings } from './saved'
import type { ListIngredient, RecipeIngredients } from './sampleIngredients'

/** One thing to buy, made from every recipe in the plan that needs it. */
export type ListLine = {
  /** Stays the same while the plan does, so a tick survives a swap. */
  key: string
  /** "Onions", "Basmati rice" */
  name: string
  /** The food it's filed under ("onion"), which is how the pantry knows it. */
  food: string
  /** "3", "450 g", "2 tbsp". null for "to taste" or "a pinch": never an amount to buy. */
  amount: string | null
  /** The dishes that need it. */
  recipes: string[]
  section: ShopSection
  /** Cupboard food that you may well have at home already. */
  cupboard: boolean
  /** The plan uses a fair amount (300 g rice), not just a little (a spoon of cumin). */
  lots: boolean
  /** How much the plan needs, to compare with the pantry's amount. null for "to taste". */
  need: PantryAmount | null
  /** Why it's on the list when no recipe needs it: "Keep stocked" or "You asked to buy it". */
  reason?: string
}

export type RecipeForList = RecipeIngredients & { name: string }

/** A recipe from the planner, with what goes into it. */
export function planRecipe(recipeId: string): RecipeForList | undefined {
  const recipe = recipeById(recipeId)
  return recipe ? { name: recipe.name, serves: recipe.serves, ingredients: recipe.ingredients } : undefined
}

// --- Amounts -------------------------------------------------------------------------

/** What kind of amount this is. Only amounts of the same kind can be added together. */
type Kind = 'g' | 'ml' | 'count' | 'vague' | `per:${string}`

type Measured = { kind: Kind; value: number; spoons: boolean }

const grams: Record<string, number> = { g: 1, gram: 1, kg: 1000, kilo: 1000, oz: 28.35, ounce: 28.35, lb: 453.6, pound: 453.6 }
const millilitres: Record<string, number> = { ml: 1, millilitre: 1, l: 1000, litre: 1000, liter: 1000 }
const spoons: Record<string, number> = { tsp: 5, teaspoon: 5, tbsp: 15, tablespoon: 15 }

/** Sizes, not units: "2 large eggs" is 2 eggs. */
const sizes = new Set(['large', 'medium', 'small', 'whole', 'piece', 'item'])
/** Amounts too small to measure. They stay as they are: "1 pinch". */
export const tinyUnits = new Set(['pinch', 'dash', 'handful', 'sprinkle', 'splash', 'drop', 'sprig'])

/** "Tbsp." → "tbsp", "slices" → "slice" */
export function cleanUnit(unit: string) {
  const u = unit.trim().toLowerCase().replace(/\.$/, '')
  if (u.length > 3 && u.endsWith('es') && /(ch|sh)es$/.test(u)) return u.slice(0, -2)
  if (u.length > 2 && u.endsWith('s') && !u.endsWith('ss')) return u.slice(0, -1)
  return u
}

function measure({ name, amount, unit }: ListIngredient): Measured {
  if (amount === null || !(amount > 0)) return { kind: 'vague', value: 0, spoons: false }
  // "1 can" and "1 tin" are the same thing.
  const u = cleanUnit(unit) === 'can' ? 'tin' : cleanUnit(unit)
  if (u === '' || sizes.has(u)) return { kind: 'count', value: amount, spoons: false }
  if (u in grams) return { kind: 'g', value: amount * grams[u], spoons: false }
  if (u in millilitres) return { kind: 'ml', value: amount * millilitres[u], spoons: false }
  if (u in spoons) return { kind: 'ml', value: amount * spoons[u], spoons: true }
  if (u === 'cup') {
    // A cup of flour weighs much less than a cup of sugar, so only convert foods we know.
    const perCup = food(name).gramsPerCup
    return perCup ? { kind: 'g', value: amount * perCup, spoons: false } : { kind: 'ml', value: amount * 240, spoons: false }
  }
  return { kind: `per:${u}`, value: amount, spoons: false }
}

/** Grams or millilitres, when the amount can be weighed or measured (not spoons or pinches). */
export function inMetric(i: ListIngredient): { value: number; unit: 'g' | 'ml' } | null {
  const m = measure(i)
  return (m.kind === 'g' || m.kind === 'ml') && !m.spoons ? { value: m.value, unit: m.kind } : null
}

/** "2 large" eggs, or no unit at all: counted, not weighed. */
export function isCounted(unit: string) {
  const u = cleanUnit(unit)
  return u === '' || sizes.has(u)
}

/** Round up to a sensible amount to buy: 5 g steps under 100 g, then 10 g steps. */
function roundUp(value: number) {
  const step = value < 100 ? 5 : 10
  return Math.ceil(value / step - 1e-9) * step
}

function metric(value: number, small: string, big: string) {
  const v = roundUp(value)
  if (v < 1000) return `${v} ${small}`
  const n = Math.ceil(v / 100 - 1e-9) / 10
  // "1 litre", "1.5 litres"
  return `${n} ${n === 1 ? big.replace(/s$/, '') : big}`
}

function halves(n: number) {
  const whole = Math.floor(n)
  return n - whole >= 0.5 ? (whole ? `${whole}½` : '½') : String(whole)
}

function spoonWords(ml: number) {
  const tsp = Math.ceil((ml / 5) * 2 - 1e-9) / 2
  if (tsp >= 3 && Number.isInteger(tsp / 3)) return `${tsp / 3} tbsp`
  if (tsp >= 3) return `${halves(tsp / 3)} tbsp`
  return `${halves(tsp)} tsp`
}

/** Counted things are bought whole: 2.5 onions means 3. */
function wholeCount(value: number) {
  return Math.max(1, Math.ceil(value - 1e-9))
}

/**
 * "A lot" is worth checking you have enough of (rice, pasta, flour, a carton of stock).
 * Spoonfuls and pinches aren't: if it's in the pantry, there's enough.
 */
function usesALot(m: Measured) {
  if (m.kind === 'vague' || m.spoons) return false
  if (m.kind === 'g' || m.kind === 'ml') return m.value >= 100
  return true
}

function needOf(m: Measured): PantryAmount | null {
  if (m.kind === 'vague') return null
  if (m.kind === 'g' || m.kind === 'ml') return { value: m.value, unit: m.kind }
  return { value: wholeCount(m.value), unit: 'count' }
}

// --- Building the list -------------------------------------------------------------------

type Pile = { name: string; amounts: Map<Kind, Measured>; recipes: Set<string> }

function capital(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * Turns a plan into one list. Each meal adds its recipe's ingredients, scaled from the recipe's
 * own number of people to the plan's. The same food from different recipes is added together.
 */
export function buildShoppingList(
  plan: Plan,
  recipeFor: (recipeId: string) => RecipeForList | undefined,
  // The plan's own number of people; older plans that didn't ask use the number in Settings.
  people: number = plan.people ?? loadPreferences().people,
): ListLine[] {
  const piles = new Map<string, Pile>()

  for (const day of plan.days) {
    if (day.off) continue
    for (const meal of day.meals) {
      const recipe = recipeFor(meal.recipeId)
      if (!recipe) continue
      const scale = people / recipe.serves
      for (const ingredient of recipe.ingredients) {
        const key = foodKey(ingredient.name)
        const pile = piles.get(key) ?? { name: key, amounts: new Map(), recipes: new Set() }
        piles.set(key, pile)
        pile.recipes.add(recipe.name)
        const m = measure(ingredient)
        const sum = pile.amounts.get(m.kind)
        pile.amounts.set(m.kind, {
          kind: m.kind,
          value: (sum?.value ?? 0) + m.value * scale,
          spoons: sum ? sum.spoons && m.spoons : m.spoons,
        })
      }
    }
  }

  const lines: ListLine[] = []
  for (const pile of piles.values()) {
    const { section, gramsEach } = food(pile.name)
    const amounts = pile.amounts

    // "2 onions" and "150 g onion": buy onions, using a typical weight for each (PRD, section 4).
    const count = amounts.get('count')
    const weight = amounts.get('g')
    if (count && weight && gramsEach) {
      count.value += weight.value / gramsEach
      amounts.delete('g')
    }
    // Tinned food is bought in tins: "400 g chopped tomatoes" and "1 tin" add up to 2 tins.
    const tin = food(pile.name).tin
    if (tin) {
      let tins = amounts.get('per:tin')?.value ?? 0
      for (const kind of ['g', 'ml'] as const) {
        const m = amounts.get(kind)
        if (m && !m.spoons) {
          tins += m.value / tin
          amounts.delete(kind)
        }
      }
      if (tins > 0) amounts.set('per:tin', { kind: 'per:tin', value: tins, spoons: false })
    }
    // "A pinch of salt" doesn't need its own line when the salt is already on the list with an amount.
    if (amounts.size > 1) amounts.delete('vague')

    for (const m of amounts.values()) {
      let name = pile.name
      let amount: string | null
      if (m.kind === 'count') {
        const n = wholeCount(m.value)
        amount = String(n)
        if (n > 1) name = plural(name)
      } else if (m.kind === 'g') {
        amount = metric(m.value, 'g', 'kg')
      } else if (m.kind === 'ml') {
        amount = m.spoons ? spoonWords(m.value) : metric(m.value, 'ml', 'litres')
      } else if (m.kind === 'vague') {
        amount = null
      } else {
        const unit = m.kind.slice(4)
        const n = wholeCount(m.value)
        amount = `${n} ${n > 1 ? plural(unit) : unit}`
      }
      lines.push({
        key: `${pile.name}|${m.kind}`,
        name: capital(name),
        food: pile.name,
        amount,
        recipes: [...pile.recipes],
        section,
        cupboard: cupboardSections.includes(section),
        lots: usesALot(m),
        need: needOf(m),
      })
    }
  }

  const order = shopSections.map((s) => s.id)
  return lines.sort((a, b) => order.indexOf(a.section) - order.indexOf(b.section) || a.name.localeCompare(b.name))
}

/** "Spaghetti bolognese, Dal and 2 more" */
export function recipesInWords(recipes: string[]) {
  if (recipes.length <= 2) return recipes.join(' and ')
  return `${recipes.slice(0, 2).join(', ')} and ${recipes.length - 2} more`
}

/** A row's second line: "450 g · Curry and Dal". */
export function lineDetail(line: ListLine) {
  if (!line.recipes.length) return line.reason ?? 'From your pantry'
  const recipes = recipesInWords(line.recipes)
  return line.amount ? `${line.amount} · ${recipes}` : `A little · ${recipes}`
}

/** A row's second line on the shopping list (not shopping mode): just the amount, "450 g". */
export function lineAmount(line: ListLine) {
  if (!line.recipes.length) return line.reason ?? 'From your pantry'
  return line.amount ?? 'A little'
}

// --- What's at home ------------------------------------------------------------------------

/** Your answer on this list: "Add to list" (buy), or "Enough" (have). */
export type Answer = 'have' | 'buy'

/** Where a line goes on the list. */
export type Place =
  /** On the list, to buy. */
  | 'buy'
  /** "Check if you have these at home": the pantry has never heard of it. */
  | 'ask'
  /**
   * "Double-check your pantry goods", at the top: the pantry says you have it, so it's not on the list, but
   * it's shown with how much the pantry has and how much the plan needs (decided 7 December 2026).
   */
  | 'check'

/**
 * The Pantry rules (PRD 3.4), in order:
 * - Ticked things stay where they are, ticked.
 * - Marked Ran out: straight onto the list.
 * - "Add to list" on this list.
 * - In the pantry: if it knows how much you have and that's too little, on the list.
 *   Otherwise under "Double-check your pantry goods" at the top, with both amounts.
 * - Never asked about: cupboard food and anything "to taste" is asked about. Fresh food goes on the list.
 */
export function whereItGoes(
  line: ListLine,
  answer: Answer | undefined,
  pantry?: PantryItem,
  ticked = false,
): Place {
  if (ticked) return 'buy'
  if (pantry?.status === 'out') return 'buy'
  if (answer === 'buy') return 'buy'
  if (pantry?.status === 'have') {
    // You said how much you have: too little goes on the list (with "You have about…").
    return hasEnough(line, pantry) === false ? 'buy' : 'check'
  }
  if (answer === 'have') return 'check'
  return line.cupboard || line.amount === null ? 'ask' : 'buy'
}

/** true or false when the pantry's amount can be compared with the plan's; null when it can't. */
export function hasEnough(line: ListLine, pantry: PantryItem | undefined): boolean | null {
  const have = pantry?.status === 'have' ? pantry.amount : undefined
  if (!have || !line.need || have.unit !== line.need.unit) return null
  return have.value >= line.need.value - 1e-9
}

/** "You have about 100 g", when the pantry knows how much is left. */
export function pantryAmountNote(pantry: PantryItem | undefined) {
  return pantry?.status === 'have' && pantry.amount ? `You have about ${amountInWords(pantry.amount)}` : undefined
}

/** "In your pantry: about 500 g · This plan needs 300 g", for "Double-check your pantry goods". */
export function checkDetail(line: ListLine, pantry: PantryItem | undefined) {
  const have = pantry?.status === 'have' && pantry.amount ? `about ${amountInWords(pantry.amount)}` : 'some'
  const need = line.amount ?? 'a little'
  return `In your pantry: ${have} · This plan needs ${need}`
}

/** A line for something the pantry wants bought anyway: Keep stocked, or "Add to list" on a Run out item. */
export function pantryLine(item: PantryItem): ListLine {
  const section = food(item.key).section
  return {
    key: `pantry|${item.key}`,
    name: item.name,
    food: item.key,
    amount: null,
    recipes: [],
    section,
    cupboard: cupboardSections.includes(section),
    lots: false,
    need: null,
    reason: item.keepStocked ? 'Keep stocked · ran out' : 'Ran out · you asked to buy it',
  }
}

// --- Saved on the phone -----------------------------------------------------------------------

export type Extra = { key: string; name: string }

/**
 * Your ticks, answers and extra items for one plan's list. Kept on the phone, so they work without signal,
 * and in your account too when you're signed in (saved.ts).
 */
export type ListState = {
  plan: string
  ticked: string[]
  answers: Record<string, Answer>
  extras: Extra[]
  /**
   * Things you've ticked that the pantry now says you have (bought rice, so it's back in the pantry).
   * Keeps how the pantry was before, so unticking puts it back.
   */
  restocked: Record<string, { name: string; before: PantryItem | null }>
}

const LIST_KEY = savedThings.list

/** A new plan starts a fresh list. Swapping, moving or skipping a meal keeps the ticks you've made. */
export function listId(plan: Plan) {
  return `${plan.start}/${plan.length - (plan.stretchedBy ?? 0)}`
}

export function emptyListState(plan: Plan): ListState {
  return { plan: listId(plan), ticked: [], answers: {}, extras: [], restocked: {} }
}

export function loadListState(plan: Plan): ListState {
  try {
    const raw = window.localStorage.getItem(LIST_KEY)
    if (!raw) return emptyListState(plan)
    const saved = JSON.parse(raw) as Partial<ListState>
    if (saved.plan !== listId(plan)) return emptyListState(plan)
    return {
      plan: saved.plan,
      ticked: Array.isArray(saved.ticked) ? saved.ticked : [],
      answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
      extras: Array.isArray(saved.extras) ? saved.extras : [],
      restocked: saved.restocked && typeof saved.restocked === 'object' ? saved.restocked : {},
    }
  } catch {
    return emptyListState(plan)
  }
}

export function saveListState(state: ListState) {
  try {
    window.localStorage.setItem(LIST_KEY, JSON.stringify(state))
  } catch {
    // Private browsing or storage switched off: the list still works, it just won't remember.
    return
  }
  changedOnPhone('list')
}

const LINES_KEY = 'forkcast:list-lines'

/**
 * Keeps the worked-out list (our own totals, not the recipes) on the phone, so it still shows
 * in the shop without signal, when Spoonacular recipes can't be fetched.
 */
export function keepLines(plan: Plan, ids: string, lines: ListLine[]) {
  try {
    window.localStorage.setItem(LINES_KEY, JSON.stringify({ plan: listId(plan), ids, lines }))
  } catch {
    // Not kept: the list is worked out again next time.
  }
}

export function keptLines(plan: Plan, ids: string): ListLine[] | null {
  try {
    const kept = JSON.parse(window.localStorage.getItem(LINES_KEY) ?? 'null') as { plan: string; ids: string; lines: ListLine[] } | null
    return kept && kept.plan === listId(plan) && kept.ids === ids && Array.isArray(kept.lines) ? kept.lines : null
  } catch {
    return null
  }
}

/** The groups in "Check if you have these at home", as in PRD 3.4 ("First shop"). */
export function checkGroup(line: ListLine): string {
  if (line.section === 'herbs-spices') return 'Herbs and spices'
  if (line.section === 'oils-sauces') return 'Oils and sauces'
  if (line.section === 'dry-food') return 'Rice, pasta and dry food'
  return 'Other bits'
}

export function sectionName(section: ShopSection) {
  return shopSections.find((s) => s.id === section)?.name ?? 'Other'
}
