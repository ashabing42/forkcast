// Turning recipe text into a recipe Forkcast can plan with: "1 1/2 cups basmati rice" becomes
// 300 g of basmati rice, and a whole pasted recipe is sorted into a title, ingredients and steps.
// Used by "Paste or type it", "Paste a link" (the page's ingredients arrive as text) and the guided add.
//
// Amounts are kept the way the shopping list and cook mode can use them (PRD 3.2.2 and 3.4):
// weights in g, liquids in ml, spoons as tsp or tbsp, pinches as they are, and counted things
// ("2 onions") with no unit. Pounds, ounces, litres and cups are converted.
import { food } from './foods'
import type { Equipment } from './preferences'
import type { MealType } from './planner'
import type { Ingredient } from './recipes'
import { fullDiet, needsFrom, type DietLabel } from './recipeRules'

// --- Numbers --------------------------------------------------------------------------------

const vulgar: Record<string, number> = {
  '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅕': 0.2, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875,
}
const words: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12,
  half: 0.5, quarter: 0.25,
}

const NUMBER = String.raw`(?:\d+\s+\d+\s*\/\s*\d+|\d+\s*[½⅓⅔¼¾⅕⅛⅜⅝⅞]|\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|[½⅓⅔¼¾⅕⅛⅜⅝⅞])`

/** "1 1/2" → 1.5, "½" → 0.5, "2,5" → 2.5. NaN when it isn't a number. */
export function readNumber(text: string): number {
  const t = text.trim()
  if (t.toLowerCase() in words) return words[t.toLowerCase()]
  let m = t.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/)
  if (m) return Number(m[1]) + Number(m[2]) / Number(m[3])
  m = t.match(/^(\d+)\s*([½⅓⅔¼¾⅕⅛⅜⅝⅞])$/)
  if (m) return Number(m[1]) + vulgar[m[2]]
  m = t.match(/^(\d+)\s*\/\s*(\d+)$/)
  if (m) return Number(m[2]) ? Number(m[1]) / Number(m[2]) : NaN
  if (t in vulgar) return vulgar[t]
  return Number(t.replace(',', '.'))
}

/** Rounds away the long decimals that come from converting: 226.796 g → 225 g, 0.333 tsp → 0.33. */
function tidy(n: number, unit: string): number {
  if (unit === 'g' || unit === 'ml') return n >= 20 ? Math.round(n / 5) * 5 : Math.round(n)
  return Math.round(n * 100) / 100
}

// --- Units ----------------------------------------------------------------------------------

type UnitRule = { unit: string; times?: number }

/** Every way of writing a unit, and what we keep it as. */
const unitWords: [RegExp, UnitRule | 'cup'][] = [
  [/^(kg|kgs|kilo|kilos|kilogram|kilograms|kilogramme|kilogrammes)$/, { unit: 'g', times: 1000 }],
  [/^(g|gs|gr|gram|grams|gramme|grammes)$/, { unit: 'g' }],
  [/^(mg)$/, { unit: 'g', times: 0.001 }],
  [/^(oz|ozs|ounce|ounces)$/, { unit: 'g', times: 28.35 }],
  [/^(lb|lbs|pound|pounds)$/, { unit: 'g', times: 453.6 }],
  [/^(ml|mls|millilitre|millilitres|milliliter|milliliters)$/, { unit: 'ml' }],
  [/^(cl|centilitre|centilitres)$/, { unit: 'ml', times: 10 }],
  [/^(dl|decilitre|decilitres)$/, { unit: 'ml', times: 100 }],
  [/^(l|ls|litre|litres|liter|liters)$/, { unit: 'ml', times: 1000 }],
  [/^(fl ?oz|fluid ounces?)$/, { unit: 'ml', times: 29.57 }],
  [/^(pints?)$/, { unit: 'ml', times: 568 }],
  [/^(cups?|c)$/, 'cup'],
  [/^(tsps?|teaspoons?|teaspoonfuls?|t)$/, { unit: 'tsp' }],
  [/^(tbsps?|tbs|tbls|tablespoons?|tablespoonfuls?|dessertspoons?)$/, { unit: 'tbsp' }],
  [/^(pinch|pinches)$/, { unit: 'pinch' }],
  [/^(dash|dashes)$/, { unit: 'dash' }],
  [/^(handfuls?)$/, { unit: 'handful' }],
  [/^(sprigs?)$/, { unit: 'sprig' }],
  [/^(tins?|cans?)$/, { unit: 'tin' }],
  [/^(jars?)$/, { unit: 'jar' }],
  [/^(packs?|packets?|pkts?)$/, { unit: 'pack' }],
  [/^(bunch|bunches)$/, { unit: 'bunch' }],
  [/^(slices?)$/, { unit: 'slice' }],
  [/^(cloves?)$/, { unit: 'clove' }],
  [/^(sticks?)$/, { unit: 'stick' }],
  [/^(heads?)$/, { unit: 'head' }],
  [/^(stalks?)$/, { unit: 'stalk' }],
  [/^(fillets?)$/, { unit: 'fillet' }],
  [/^(cubes?)$/, { unit: 'cube' }],
  [/^(rashers?)$/, { unit: 'rasher' }],
  [/^(sheets?)$/, { unit: 'sheet' }],
  [/^(knobs?)$/, { unit: 'knob' }],
  [/^(drops?)$/, { unit: 'drop' }],
  [/^(splash|splashes)$/, { unit: 'splash' }],
  // Sizes are not units: "2 large eggs" is 2 eggs.
  [/^(large|medium|small|big|whole)$/, { unit: '' }],
]

function unitRule(word: string): UnitRule | 'cup' | null {
  const w = word.toLowerCase().replace(/\.$/, '')
  for (const [pattern, rule] of unitWords) if (pattern.test(w)) return rule
  return null
}

// --- One ingredient -------------------------------------------------------------------------

/** "onion, finely chopped" → "onion". "chopped tomatoes (1 tin)" → "chopped tomatoes". */
export function foodName(text: string): string {
  return (
    text
      .replace(/\([^)]*\)/g, ' ')
      .split(/,|;| - | – /)[0]
      .replace(/^(of|x)\s+/i, '')
      .replace(/\b(to taste|to serve|optional|for (frying|serving|greasing|the pan))\b.*$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase() || text.trim().toLowerCase()
  )
}

/** The words in front of a food that mean "a little, to taste": "salt and pepper", "oil for frying". */
const toTaste = /\b(to taste|to season|for seasoning|as needed|as required|season(ing)? with)\b/i

/**
 * One line of an ingredients list, read into an amount, a unit and a food:
 *   "200g onion, chopped"           → 200 g onion
 *   "1 1/2 cups basmati rice"       → 300 g basmati rice (rice is weighed by the cup)
 *   "2 x 400g tins chopped tomatoes" → 800 g chopped tomatoes
 *   "1 (400 g) tin chickpeas"       → 400 g chickpeas
 *   "3 large eggs"                  → 3 eggs, counted
 *   "Salt and pepper, to taste"     → no amount (never an amount to buy)
 */
export function readIngredient(line: string): Ingredient {
  const text = line
    .replace(/^[\s•*·\-–—▢□☐◦‣⁃]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
  let rest = text
  let amount: number | null = null
  let unit = ''

  const lead = rest.match(new RegExp(String.raw`^(${NUMBER}|a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half)(?:\s*(?:-|–|to)\s*(${NUMBER}))?\s*`, 'i'))
  if (lead && (/\d|[½⅓⅔¼¾⅕⅛⅜⅝⅞]/.test(lead[1]) || /\s/.test(lead[0]) || lead[0].length === rest.length)) {
    // A range, "2-3 carrots": take the bigger one, so there's enough.
    const first = readNumber(lead[1])
    const second = lead[2] ? readNumber(lead[2]) : NaN
    const n = Number.isFinite(second) ? Math.max(first, second) : first
    if (Number.isFinite(n) && n > 0) {
      amount = n
      rest = rest.slice(lead[0].length)
    }
  }

  if (amount !== null) {
    // "2 x 400g tins", "1 (400 g) tin": the weight inside tells us more than the count.
    const pack = rest.match(new RegExp(String.raw`^(?:x\s*|\(\s*)(${NUMBER})\s*([a-zA-Z]+\.?)\s*\)?\s*`, 'i'))
    if (pack) {
      const inner = unitRule(pack[2])
      if (inner && inner !== 'cup' && (inner.unit === 'g' || inner.unit === 'ml')) {
        amount = amount * readNumber(pack[1]) * (inner.times ?? 1)
        unit = inner.unit
        rest = rest.slice(pack[0].length).replace(/^(tins?|cans?|jars?|packs?|packets?|bags?|cartons?|bottles?|pots?|tubs?)\s+(of\s+)?/i, '')
        return { text, name: foodName(rest), amount: tidy(amount, unit), unit }
      }
    }
    // The unit: one word ("g", "cups", "tbsp."), or two ("fl oz").
    const two = rest.match(/^([a-zA-Z]+\.?\s[a-zA-Z]+\.?)\b\s*/)
    const one = rest.match(/^([a-zA-Z]+\.?)(?=[\s,(]|$)\s*/) ?? rest.match(/^(g|kg|ml|l|oz|lb)(?=[a-z])/i)
    const tryTwo = two ? unitRule(two[1]) : null
    const tryOne = one ? unitRule(one[1]) : null
    const matched = tryTwo ? { rule: tryTwo, length: two![0].length } : tryOne ? { rule: tryOne, length: one![0].length } : null
    // "1 small onion": a size, then maybe a unit after it ("1 large tin").
    if (matched) {
      rest = rest.slice(matched.length).replace(/^of\s+/i, '')
      let rule = matched.rule
      if (rule !== 'cup' && rule.unit === '') {
        const after = rest.match(/^([a-zA-Z]+)\s+/)
        const next = after ? unitRule(after[1]) : null
        if (next && (next === 'cup' || next.unit !== '')) {
          rule = next
          rest = rest.slice(after![0].length).replace(/^of\s+/i, '')
        }
      }
      if (rule === 'cup') {
        const name = foodName(rest)
        // A cup of flour weighs less than a cup of sugar: only weigh foods we know, otherwise measure it.
        const perCup = food(name).gramsPerCup
        if (perCup) return { text, name, amount: tidy(amount * perCup, 'g'), unit: 'g' }
        return { text, name, amount: tidy(amount * 240, 'ml'), unit: 'ml' }
      }
      amount = amount * (rule.times ?? 1)
      unit = rule.unit
    }
  }

  const name = foodName(rest)
  if (amount === null && toTaste.test(text)) return { text, name, amount: null, unit: '' }
  if (amount === null) return { text, name, amount: null, unit: '' }
  return { text, name, amount: tidy(amount, unit), unit }
}

/** How an ingredient will be counted, in words, so you can check we read it right: "200 g", "3", "to taste". */
export function amountShown(i: Pick<Ingredient, 'amount' | 'unit'>): string {
  if (i.amount === null) return 'To taste'
  const n = Number.isInteger(i.amount) ? String(i.amount) : String(Math.round(i.amount * 100) / 100)
  return i.unit ? `${n} ${i.unit}` : n
}

// --- Bits of a recipe -----------------------------------------------------------------------

/** "Serves 4", "Makes 12", "4 servings", "for 2 people", "4-6 portions" → 4. */
export function readServes(text: string): number | null {
  const m =
    text.match(/\b(?:serves|makes|feeds|yield|yields|servings?|portions?)\s*:?\s*(\d+)/i) ??
    text.match(/\b(\d+)\s*(?:-|–|to)?\s*\d*\s*(?:servings?|portions?|people|persons)\b/i) ??
    text.match(/\bfor\s+(\d+)\s*(?:people|persons)?\b/i) ??
    text.trim().match(/^(\d+)$/)
  const n = m ? Number(m[1]) : NaN
  return Number.isInteger(n) && n > 0 && n <= 50 ? n : null
}

/** "45 minutes", "1 hr 15 mins", "1½ hours" → minutes. null when there's no time. */
export function readMinutes(text: string): number | null {
  const hours = text.match(new RegExp(String.raw`(${NUMBER})\s*(?:hours?|hrs?|h)\b`, 'i'))
  const mins = text.match(/(\d+)\s*(?:minutes?|mins?|m)\b/i)
  const total = (hours ? readNumber(hours[1]) * 60 : 0) + (mins ? Number(mins[1]) : 0)
  return total > 0 && total < 60 * 72 ? Math.round(total) : null
}

// Foods that mean a recipe isn't vegetarian, vegan, gluten free or dairy free. A guess you check.
const meatFish = /\b(beef|steak|chicken|pork|lamb|bacon|ham|sausages?|mince|turkey|chorizo|pancetta|salami|prosciutto|duck|veal|venison|gammon|salmon|tuna|cod|haddock|mackerel|sardines?|anchov\w*|prawns?|shrimps?|crab|lobster|mussels?|clams?|scallops?|squid|fish|gelatine?|lard|suet|oyster sauce|worcestershire)\b/
const animal = /\b(eggs?|honey|mayonnaise|mayo|milk|butter|cheese|cheddar|parmesan|halloumi|mozzarella|feta|ricotta|mascarpone|paneer|cream|creme fraiche|crème fraîche|yogh?urt|ghee|buttermilk)\b/
const dairy = /\b(milk|butter|cheese|cheddar|parmesan|halloumi|mozzarella|feta|ricotta|mascarpone|paneer|cream|creme fraiche|crème fraîche|yogh?urt|ghee|buttermilk)\b/
const notDairy = /\b(coconut|oat|almond|soya?|rice|cashew|vegan|plant|dairy[- ]free|peanut|cocoa)\s+(milk|butter|cream|cheese|yogh?urt)\b/g
const gluten = /\b(flour|bread|breadcrumbs|pasta|penne|spaghetti|fusilli|linguine|tagliatelle|lasagne|macaroni|noodles?|couscous|bulgur|semolina|barley|rye|wraps?|tortillas?|pitta|naan|soy sauce|beer|crackers?|biscuits?|pastry|oats|granola|seitan)\b/
const notGluten = /\b(gluten[- ]free|rice noodles?|corn tortillas?|tamari|rice flour|cornflour|corn flour|chickpea flour|gram flour|buckwheat|coconut flour|almond flour)\b/g

/**
 * Our best guess at the diets a recipe fits, from its ingredients. Shown ticked for you to check:
 * these are hard rules for plans, so it's yours to confirm.
 */
export function guessDiet(ingredients: Pick<Ingredient, 'name' | 'text'>[]): DietLabel[] {
  const all = ingredients.map((i) => `${i.name} ${i.text}`.toLowerCase()).join(' | ')
  const out: DietLabel[] = []
  const noDairyFree = all.replace(notDairy, ' ')
  const hasMeat = meatFish.test(all)
  if (!hasMeat) out.push('Vegetarian')
  if (!hasMeat && !animal.test(noDairyFree)) out.push('Vegan')
  if (!gluten.test(all.replace(notGluten, ' '))) out.push('Gluten free')
  if (!dairy.test(noDairyFree)) out.push('Dairy free')
  return fullDiet(out)
}

/** Which meals a recipe suits, from words like "breakfast" in its title or category. Dinner if we can't tell. */
export function guessMeals(text: string): MealType[] {
  const t = text.toLowerCase()
  const meals: MealType[] = []
  if (/breakfast|brunch|porridge|pancake|granola|overnight oats/.test(t)) meals.push('breakfast')
  if (/\blunch|sandwich|salad|soup|wrap\b/.test(t)) meals.push('lunch')
  if (/snack|dessert|\bcakes?\b|cookie|biscuit|muffin|brownie|flapjack|dip\b|energy ball|bites?\b/.test(t)) meals.push('snacks')
  if (/dinner|main|supper|curry|stew|casserole|pasta|risotto|pie\b|roast|chilli|soup|traybake/.test(t) || meals.length === 0) meals.push('dinner')
  return [...new Set(meals)]
}

/** What a recipe needs in the kitchen, from what it says to get out and what its steps say. */
export function guessNeeds(steps: string[], equipment: string[] = []): Equipment[] {
  return needsFrom([...equipment, ...steps])
}

// --- A whole pasted recipe ------------------------------------------------------------------

/** What we read from a pasted or imported recipe, before you check it. */
export type RecipeDraft = {
  title: string
  serves: number | null
  minutes: number | null
  ingredients: string[]
  steps: string[]
  /** Something to do ahead: "Soak the beans overnight". */
  prep: string
  /** Words that say which meal it's for: the page's category, or the title. */
  mealHint: string
  image: string | null
  source: { name: string; url: string } | null
}

const ingredientsHeading = /^(ingredients?|you(?:'|’)?ll need|you will need|what you need|shopping list)\b/i
const stepsHeading = /^(method|methods|instructions?|directions?|steps|preparation|how to make it|how to make|to make|cooking instructions)\s*:?$/i
const otherHeading = /^(notes?|recipe notes|tips?|nutrition.*|equipment|serving suggestions?|to serve|storage|video|reviews?|comments?)\s*:?$/i
const prepWords = /\b(overnight|the night before|the day before|in advance|ahead|soak|defrost|thaw|marinate)\b/i

/**
 * Bits of the page that come along when you copy a recipe, and aren't part of it:
 * buttons ("Print Recipe"), unit switches ("US Customary Metric"), "1x 2x 3x", difficulty, and
 * "Step 1" labels on their own line.
 */
const junk =
  /^((print|pin|save|rate|share|jump to|email)( this)?( recipe)?|us customary|metric|imperial|us customary metric|(\d+x\s*)+|easy|medium|hard|more effort|a challenge|step\s*\d{1,2}\s*:?|\d+\s*ratings?|\d+\s*reviews?|cuisine:.*|course:.*|keyword:.*|author:.*|calories:.*)$/i

/** A heading without its marks: "## Method", "**Ingredients:**", "INGREDIENTS (serves 4)" → plain words. */
function headingText(line: string) {
  return line.replace(/^[#*_\s]+/, '').replace(/[*_]+$/, '').replace(/[*_]+(?=\s*:?\s*$)/, '').trim()
}

function isIngredientsHeading(line: string) {
  const h = headingText(line)
  // "Ingredients", "Ingredients (serves 4):", "You'll need": short, and nothing else on the line.
  return ingredientsHeading.test(h) && h.length <= 40 && !/\d+\s*(g|ml|tbsp|tsp)\b/i.test(h)
}

function looksLikeIngredient(line: string) {
  return new RegExp(String.raw`^[\s•*·\-–—▢□☐]*(${NUMBER}|a |an |one |two |three |half )`, 'i').test(line) && line.length < 90 && !/\.\s+[A-Z]/.test(line)
}

function stripNumbering(line: string) {
  return line
    .replace(/^\s*(?:step\s*)?\d{1,2}\s*[.):-]\s*/i, '')
    .replace(/^[\s•*·\-–—▢□☐]+/, '')
    .trim()
}

function stripBullet(line: string) {
  return line.replace(/^[\s•*·\-–—▢□☐◦‣⁃]+/, '').trim()
}

/** Time from the lines that give one: the total if there is one, otherwise prep and cook added up. */
function readTime(lines: string[]): number | null {
  const all = lines.join('  ')
  const total = all.match(/\b(?:total(?: time)?|ready in|takes)\s*:?\s*([^A-Za-z]*\d[^:]*?)(?=\s{2,}|\s*(?:prep|cook|serv|$))/i)
  if (total) {
    const n = readMinutes(total[1])
    if (n) return n
  }
  const parts = [...all.matchAll(/\b(?:prep(?:aration)?(?: time)?|cook(?:ing)?(?: time)?)\s*:?\s*([^A-Za-z]*\d[^:]*?)(?=\s{2,}|\s*(?:prep|cook|total|serv|$))/gi)]
  if (parts.length) {
    const sum = parts.reduce((n, m) => n + (readMinutes(m[1]) ?? 0), 0)
    if (sum > 0) return sum
  }
  return lines.length ? readMinutes(lines[0]) : null
}

/** One long paragraph of method becomes one step per sentence, so cook mode can go a step at a time. */
function splitSentences(step: string): string[] {
  return step
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/**
 * Sorts a pasted recipe into a title, servings, time, ingredients and steps. Works best with headings
 * like "Ingredients" and "Method", but copes without: short lines that start with an amount are
 * ingredients, and longer sentences are steps. You always check the result before it's saved.
 */
export function readRecipeText(raw: string): RecipeDraft {
  const lines = raw
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
  const draft: RecipeDraft = { title: '', serves: null, minutes: null, ingredients: [], steps: [], prep: '', mealHint: '', image: null, source: null }
  let part: 'top' | 'ingredients' | 'steps' | 'other' = 'top'
  let sawHeadings = false
  const timeLines: string[] = []
  // Lines above the first heading that aren't the title: if headings come later, they were a description.
  const top = { ingredients: [] as string[], steps: [] as string[] }

  for (const line of lines) {
    if (!line) continue
    const heading = headingText(line)
    if (isIngredientsHeading(line)) {
      part = 'ingredients'
      sawHeadings = true
      draft.serves ??= readServes(heading)
      continue
    }
    if (stepsHeading.test(heading)) {
      part = 'steps'
      sawHeadings = true
      continue
    }
    if (otherHeading.test(heading)) {
      part = 'other'
      continue
    }
    if (part === 'other') continue
    if (junk.test(stripBullet(line))) continue
    // Servings and time can be anywhere above the steps.
    if (part !== 'steps' && line.length < 80 && /\b(serves|makes|feeds|servings?|portions?|yields?)\b/i.test(line)) {
      draft.serves ??= readServes(line)
      if (draft.serves) continue
    }
    // A time is a label ("Prep: 10 mins", "Total time 45 minutes") or a short line, never a sentence.
    const timeLabel =
      /^((prep|preparation|cook|cooking|total|active|hands[- ]on)(\s+time)?\s*:|(prep|cook|cooking|total|active)\s+time\b|ready in\b|time\s*:)/i.test(heading)
    const shortTime = line.length < 30 && !/[.!]$/.test(line)
    if (part !== 'steps' && (timeLabel || shortTime) && line.length < 90 && /\b(min|mins|minutes|hour|hours|hrs?|time)\b/i.test(line) && !looksLikeIngredient(line)) {
      if (readMinutes(line)) {
        timeLines.push(line)
        continue
      }
    }
    if (part === 'top') {
      if (!draft.title && !looksLikeIngredient(line) && heading.length <= 80) {
        draft.title = heading.replace(/^(recipe|title)\s*:\s*/i, '')
        continue
      }
      // No headings (yet): sort by what the line looks like.
      if (looksLikeIngredient(line) && top.steps.length === 0) top.ingredients.push(stripBullet(line))
      else if (line.length > 25 || /^\s*(step\s*)?\d{1,2}\s*[.)]/i.test(line)) top.steps.push(stripNumbering(line))
      else if (top.steps.length === 0) top.ingredients.push(stripBullet(line))
      else top.steps.push(stripNumbering(line))
      continue
    }
    if (part === 'ingredients') {
      // A sub-heading inside the list, like "For the sauce:" or "For the sauce", isn't an ingredient.
      if (/:$/.test(line) && !looksLikeIngredient(line)) continue
      if (/^for (the )?[a-z ]{2,30}$/i.test(stripBullet(line))) continue
      draft.ingredients.push(stripBullet(line))
      continue
    }
    const step = stripNumbering(line)
    if (step && !/:$/.test(step)) draft.steps.push(step)
  }

  if (!sawHeadings) {
    draft.ingredients = top.ingredients
    draft.steps = top.steps
    // A step written as one long paragraph is fine; but if nothing looked like a step,
    // the long lines in the list probably were steps.
    if (draft.steps.length === 0) {
      draft.steps = draft.ingredients.filter((l) => !looksLikeIngredient(l) && l.length > 40)
      draft.ingredients = draft.ingredients.filter((l) => !draft.steps.includes(l))
    }
  } else {
    // Headings for one part only: the other part comes from the lines above it.
    if (!draft.ingredients.length) draft.ingredients = top.ingredients
    if (!draft.steps.length) draft.steps = top.steps
  }
  if (draft.steps.length === 1) draft.steps = splitSentences(draft.steps[0])
  draft.minutes = readTime(timeLines)
  draft.prep = draft.steps.find((s) => prepWords.test(s) && /\b(overnight|night before|day before|in advance|ahead)\b/i.test(s)) ?? ''
  draft.mealHint = draft.title
  return draft
}
