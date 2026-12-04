// The shopping list: every ingredient in the plan, added together, in grams or millilitres where
// that makes sense, and grouped by part of the shop. See PRD 3.4 and the edge cases in section 4.
//
// Pantry isn't built yet. For now, cupboard food (rice, oil, spices...) is asked about on the list
// itself ("Check if you have these at home"), and the answers are kept for this list only. When
// Pantry arrives, its answers replace these: see `whereItGoes`.
import { cupboardSections, food, foodKey, plural, shopSections, type ShopSection } from './foods'
import { recipeById, type Plan } from './planner'
import { sampleIngredients, type ListIngredient, type RecipeIngredients } from './sampleIngredients'

/** Plans don't ask how many people yet, and every sample recipe is for 2. */
export const defaultPeople = 2

/** One thing to buy, made from every recipe in the plan that needs it. */
export type ListLine = {
  /** Stays the same while the plan does, so a tick survives a swap. */
  key: string
  /** "Onions", "Basmati rice" */
  name: string
  /** "3", "450 g", "2 tbsp". null for "to taste" or "a pinch": never an amount to buy. */
  amount: string | null
  /** The dishes that need it. */
  recipes: string[]
  section: ShopSection
  /** Cupboard food that you may well have at home already. */
  cupboard: boolean
}

export type RecipeForList = RecipeIngredients & { name: string }

/** A recipe from the planner, with what goes into it. */
export function planRecipe(recipeId: string): RecipeForList | undefined {
  const recipe = recipeById(recipeId)
  const ingredients = sampleIngredients[recipeId]
  return recipe && ingredients ? { name: recipe.name, ...ingredients } : undefined
}

// --- Amounts -------------------------------------------------------------------------

/** What kind of amount this is. Only amounts of the same kind can be added together. */
type Kind = 'g' | 'ml' | 'count' | 'vague' | `per:${string}`

type Measured = { kind: Kind; value: number; spoons: boolean }

const grams: Record<string, number> = { g: 1, gram: 1, kg: 1000, kilo: 1000, oz: 28.35, ounce: 28.35, lb: 453.6, pound: 453.6 }
const millilitres: Record<string, number> = { ml: 1, millilitre: 1, l: 1000, litre: 1000, liter: 1000 }
const spoons: Record<string, number> = { tsp: 5, teaspoon: 5, tbsp: 15, tablespoon: 15 }

/** "Tbsp." → "tbsp", "slices" → "slice" */
function cleanUnit(unit: string) {
  const u = unit.trim().toLowerCase().replace(/\.$/, '')
  if (u.length > 3 && u.endsWith('es') && /(ch|sh)es$/.test(u)) return u.slice(0, -2)
  if (u.length > 2 && u.endsWith('s') && !u.endsWith('ss')) return u.slice(0, -1)
  return u
}

function measure({ name, amount, unit }: ListIngredient): Measured {
  if (amount === null || !(amount > 0)) return { kind: 'vague', value: 0, spoons: false }
  const u = cleanUnit(unit)
  if (u === '') return { kind: 'count', value: amount, spoons: false }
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

/** Round up to a sensible amount to buy: 5 g steps under 100 g, then 10 g steps. */
function roundUp(value: number) {
  const step = value < 100 ? 5 : 10
  return Math.ceil(value / step - 1e-9) * step
}

function metric(value: number, small: string, big: string) {
  const v = roundUp(value)
  return v < 1000 ? `${v} ${small}` : `${Math.ceil(v / 100 - 1e-9) / 10} ${big}`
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
  people: number = plan.people ?? defaultPeople,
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
        amount,
        recipes: [...pile.recipes],
        section,
        cupboard: cupboardSections.includes(section),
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
  const recipes = recipesInWords(line.recipes)
  return line.amount ? `${line.amount} · ${recipes}` : `A little · ${recipes}`
}

// --- What's at home ------------------------------------------------------------------------

/** Your answer to "Do you have this at home?" */
export type Answer = 'have' | 'buy'

/**
 * Where a line goes: on the list, in "Check if you have these at home", or in "You have these".
 * Fresh food always goes on the list. Cupboard food, and anything "to taste", is asked about first.
 * Later, Pantry gives the answer instead of asking (PRD 3.4, "Pantry rules").
 */
export function whereItGoes(line: ListLine, answer: Answer | undefined): 'buy' | 'ask' | 'have' {
  if (answer) return answer
  return line.cupboard || line.amount === null ? 'ask' : 'buy'
}

// --- Saved on the phone -----------------------------------------------------------------------

export type Extra = { key: string; name: string }

/** Your ticks, answers and extra items for one plan's list. Kept on the phone, so they work without signal. */
export type ListState = {
  plan: string
  ticked: string[]
  answers: Record<string, Answer>
  extras: Extra[]
}

const LIST_KEY = 'forkcast:list'

/** A new plan starts a fresh list. Swapping a meal keeps the ticks you've made. */
export function listId(plan: Plan) {
  return `${plan.start}/${plan.length}`
}

export function emptyListState(plan: Plan): ListState {
  return { plan: listId(plan), ticked: [], answers: {}, extras: [] }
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
