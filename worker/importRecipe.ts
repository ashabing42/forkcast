// "Paste a link": reads a recipe from a recipe website, without Spoonacular (PRD 3.2.2 b).
//
// Most recipe sites describe each recipe for search engines in a hidden, standard block of data
// (schema.org "Recipe", written as JSON-LD). We fetch the page here on our server, because a browser
// isn't allowed to read other websites, find that block and pass back the title, servings, time,
// ingredients and steps as plain text. The app then reads the amounts (src/data/recipeText.ts) and
// shows everything for you to check before it's saved. Nothing is kept here.
import type { ImportedRecipe, ImportProblem } from '../src/data/recipes.ts'

export type { ImportedRecipe, ImportProblem }

export class ImportError extends Error {
  readonly problem: ImportProblem
  constructor(problem: ImportProblem) {
    super(problem)
    this.problem = problem
  }
}

/** Pages bigger than this are cut off: a recipe's data is near the top. */
const MAX_BYTES = 3_000_000
const TIMEOUT_MS = 10_000

/** Only ordinary web addresses: not this computer, not a home or office network. */
export function checkLink(raw: string): URL {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    throw new ImportError('bad-link')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new ImportError('bad-link')
  if (url.username || url.password) throw new ImportError('bad-link')
  if (url.port && url.port !== '80' && url.port !== '443') throw new ImportError('bad-link')
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  const privateHost =
    !host.includes('.') ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^(127|10|0)\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
    host.includes(':')
  if (privateHost) throw new ImportError('bad-link')
  url.hash = ''
  return url
}

async function readPage(url: URL): Promise<string> {
  let response: Response
  try {
    response = await fetch(url.toString(), {
      headers: {
        // A plain browser-like request: some recipe sites turn away anything that doesn't look like one.
        'user-agent': 'Mozilla/5.0 (compatible; ForkcastRecipeReader/1.0; +https://forkcast.app)',
        accept: 'text/html,application/xhtml+xml',
        'accept-language': 'en-GB,en;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new ImportError('unreachable')
  }
  if (!response.ok) throw new ImportError('unreachable')
  const type = response.headers.get('content-type') ?? ''
  if (type && !/html|xml/.test(type)) throw new ImportError('not-a-recipe')
  if (!response.body) return await response.text()
  // Read only the first few megabytes.
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    size += value.byteLength
  }
  void reader.cancel().catch(() => undefined)
  const all = new Uint8Array(size)
  let at = 0
  for (const c of chunks) {
    all.set(c, at)
    at += c.byteLength
  }
  return new TextDecoder().decode(all)
}

// --- Finding the recipe on the page -----------------------------------------------------------

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }
type JsonObject = { [key: string]: Json }

function isObject(x: Json | undefined): x is JsonObject {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}

function isRecipe(x: JsonObject) {
  const type = x['@type']
  const types = Array.isArray(type) ? type : [type]
  return types.some((t) => typeof t === 'string' && t.toLowerCase() === 'recipe')
}

/** Every block of search-engine data on the page. */
export function dataBlocks(html: string): Json[] {
  const blocks: Json[] = []
  const pattern = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi
  for (const match of html.matchAll(pattern)) {
    const text = match[1].trim().replace(/^<!\[CDATA\[|\]\]>$/g, '')
    try {
      blocks.push(JSON.parse(text) as Json)
    } catch {
      // Some sites put stray characters in: try once more without control characters.
      try {
        // oxlint-disable-next-line no-control-regex -- removing stray control characters is the point
        blocks.push(JSON.parse(text.replace(/[\u0000-\u001f]+/g, ' ')) as Json)
      } catch {
        // Not readable: skip it.
      }
    }
  }
  return blocks
}

/** The first Recipe in the data, wherever it's tucked away (in a list, in "@graph", in "mainEntity"). */
export function findRecipe(data: Json, depth = 0): JsonObject | null {
  if (depth > 6) return null
  if (Array.isArray(data)) {
    for (const item of data) {
      const found = findRecipe(item, depth + 1)
      if (found) return found
    }
    return null
  }
  if (!isObject(data)) return null
  if (isRecipe(data)) return data
  for (const key of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item']) {
    const found = data[key] !== undefined ? findRecipe(data[key], depth + 1) : null
    if (found) return found
  }
  return null
}

// --- Reading its parts ------------------------------------------------------------------------

const entities: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', frac12: '½', frac14: '¼', frac34: '¾',
  frac13: '⅓', frac23: '⅔', deg: '°', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…',
}

/** Plain text: no HTML tags, no "&amp;", no runs of spaces. */
export function plain(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z0-9]+);/gi, (m, name: string) => entities[name.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim()
}

function text(x: Json | undefined): string {
  if (typeof x === 'string') return plain(x)
  if (typeof x === 'number') return String(x)
  if (Array.isArray(x)) return x.map(text).filter(Boolean).join(', ')
  if (isObject(x)) return text(x.text ?? x.name ?? x['@value'])
  return ''
}

/** "PT1H30M" → 90. Also copes with "45 minutes". */
export function durationMinutes(x: Json | undefined): number | null {
  const t = text(x)
  if (!t) return null
  const iso = t.match(/^P(?:(\d+)D)?T?(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:\d+(?:\.\d+)?S)?$/i)
  let total = NaN
  if (iso) total = Number(iso[1] ?? 0) * 1440 + Number(iso[2] ?? 0) * 60 + Number(iso[3] ?? 0)
  else {
    const h = t.match(/(\d+)\s*h/i)
    const m = t.match(/(\d+)\s*m/i)
    if (h || m) total = Number(h?.[1] ?? 0) * 60 + Number(m?.[1] ?? 0)
  }
  return total > 0 && total < 60 * 72 ? Math.round(total) : null
}

/** "4", "Serves 4", ["4", "4 servings"], "4-6" → 4. */
export function servesFrom(x: Json | undefined): number | null {
  const values = Array.isArray(x) ? x : [x]
  for (const v of values) {
    const m = text(v).match(/(\d+)/)
    const n = m ? Number(m[1]) : NaN
    if (Number.isInteger(n) && n > 0 && n <= 50) return n
  }
  return null
}

/** The method: plain strings, HowToStep objects, or HowToSection groups of steps. */
export function stepsFrom(x: Json | undefined, depth = 0): string[] {
  if (depth > 4 || x === undefined || x === null) return []
  if (typeof x === 'string') {
    const t = x.includes('<') ? x.replace(/<\/(p|li)>|<br\s*\/?>/gi, '\n') : x
    return t
      .split(/\n+/)
      .map((s) => plain(s).replace(/^\s*(?:step\s*)?\d{1,2}\s*[.):]\s*/i, ''))
      .filter(Boolean)
  }
  if (Array.isArray(x)) return x.flatMap((item) => stepsFrom(item, depth + 1))
  if (isObject(x)) {
    if (x.itemListElement !== undefined) return stepsFrom(x.itemListElement, depth + 1)
    const t = text(x.text ?? x.name)
    return t ? [t] : []
  }
  return []
}

function imageFrom(x: Json | undefined): string | null {
  const first = Array.isArray(x) ? x[0] : x
  const url = typeof first === 'string' ? first : isObject(first) ? first.url ?? first.contentUrl : null
  return typeof url === 'string' && /^https:\/\//.test(url) ? url : null
}

/** The site's name for the credit: "BBC Good Food", or else its address without "www.". */
function siteName(page: URL, html: string, recipe: JsonObject): string {
  const publisher = recipe.publisher
  const fromData = isObject(publisher) ? text(publisher.name) : ''
  if (fromData) return fromData.slice(0, 60)
  const og = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i)
  if (og) return plain(og[1]).slice(0, 60)
  return page.hostname.replace(/^www\./, '')
}

/** The recipe on a page, or null when the page doesn't describe one. */
export function recipeFromPage(html: string, page: URL): ImportedRecipe | null {
  let recipe: JsonObject | null = null
  for (const block of dataBlocks(html)) {
    recipe = findRecipe(block)
    if (recipe) break
  }
  if (!recipe) return null
  const title = text(recipe.name).slice(0, 120)
  const ingredients = (Array.isArray(recipe.recipeIngredient) ? recipe.recipeIngredient : Array.isArray(recipe.ingredients) ? recipe.ingredients : [])
    .map(text)
    .filter(Boolean)
    .slice(0, 80)
  const steps = stepsFrom(recipe.recipeInstructions).slice(0, 60)
  if (!title || !ingredients.length) return null
  const minutes =
    durationMinutes(recipe.totalTime) ??
    (() => {
      const prep = durationMinutes(recipe.prepTime) ?? 0
      const cook = durationMinutes(recipe.cookTime) ?? 0
      return prep + cook > 0 ? prep + cook : null
    })()
  return {
    title,
    serves: servesFrom(recipe.recipeYield ?? recipe.yield),
    minutes,
    ingredients,
    steps,
    mealHint: [text(recipe.recipeCategory), text(recipe.keywords), title].filter(Boolean).join(' ').slice(0, 300),
    image: imageFrom(recipe.image),
    source: { name: siteName(page, html, recipe), url: page.toString() },
  }
}

/** Fetches a recipe page and reads its recipe. Throws an ImportError saying what went wrong. */
export async function importRecipe(link: string): Promise<ImportedRecipe> {
  const url = checkLink(link)
  const html = await readPage(url)
  const recipe = recipeFromPage(html, url)
  if (!recipe) throw new ImportError('not-a-recipe')
  return recipe
}
