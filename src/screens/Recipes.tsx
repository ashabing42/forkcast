import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '../components/Button'
import { DishIcon } from '../components/icons'
import { RecipeCard } from '../components/RecipeCard'
import { StickyNote } from '../components/StickyNote'
import { Tag } from '../components/Tag'
import { Warning } from '../components/Warning'
import {
  getRecipe,
  searchRecipes,
  type ApiResult,
  type Recipe,
  type RecipeProblem,
  type RecipeSummary,
} from '../data/recipes'
import { CHANGE, navigate, openRecipe, recipeIdFromPath } from '../navigation/routes'
import './Recipes.css'

/** The Recipes tab: find real recipes and open one to see exactly how to make it. */
export function Recipes() {
  const recipeId = useRecipeId()
  // The list stays here while a recipe is open, so going back shows the same results.
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Loadable<RecipeSummary[]>>({ state: 'loading' })
  const [searched, setSearched] = useState('')

  const runSearch = (words: string) => {
    setSearched(words)
    setResults({ state: 'loading' })
    searchRecipes(words).then((r) => setResults(fromResult(r)))
  }

  // Popular recipes to start with, before any search.
  useEffect(() => {
    let current = true
    searchRecipes('').then((r) => current && setResults(fromResult(r)))
    return () => {
      current = false
    }
  }, [])

  if (recipeId !== null) return <RecipeDetail key={recipeId} id={recipeId} />

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    runSearch(query.trim())
  }

  return (
    <main className="screen recipes has-tab-bar">
      <h1 className="screen-title">Recipes</h1>

      <form className="recipes__search" role="search" onSubmit={onSubmit}>
        <label className="label" htmlFor="recipe-search">
          Find a recipe
        </label>
        <div className="recipes__search-row">
          <input
            id="recipe-search"
            className="recipes__field"
            type="search"
            placeholder="Try curry, soup or pasta"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            enterKeyHint="search"
          />
          <Button type="submit" className="recipes__search-button">
            Search
          </Button>
        </div>
      </form>

      <section className="recipes__results" aria-live="polite">
        <h2 className="label">{searched ? `Recipes for “${searched}”` : 'Popular to start with'}</h2>
        <Results results={results} onRetry={() => runSearch(searched)} />
      </section>

      <Credit />
    </main>
  )
}

function Results({ results, onRetry }: { results: Loadable<RecipeSummary[]>; onRetry: () => void }) {
  if (results.state === 'loading') return <p className="body muted">Finding recipes…</p>
  if (results.state === 'problem') return <Problem problem={results.problem} onRetry={onRetry} />
  if (results.data.length === 0) {
    return (
      <StickyNote title="Nothing found">Try fewer words, or the name of one main ingredient, like “chicken”.</StickyNote>
    )
  }
  return (
    <ul className="recipes__list">
      {results.data.map((r) => (
        <li key={r.id}>
          <a
            className="recipe-row"
            href={`/recipes/${r.id}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
              e.preventDefault()
              openRecipe(r.id)
            }}
          >
            <Thumb image={r.image} />
            <span className="recipe-row__text">
              <span className="dish">{r.title}</span>
              <span className="recipe-row__facts">
                {r.minutes !== null && <Tag>{r.minutes} min</Tag>}
                {r.serves !== null && <span>Serves {r.serves}</span>}
                {r.diet.slice(0, 1).map((d) => (
                  <span key={d}>· {d}</span>
                ))}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Thumb({ image }: { image: string | null }) {
  if (image) return <img className="recipe-row__thumb" src={image} alt="" loading="lazy" />
  return (
    <span className="recipe-row__thumb recipe-row__thumb--empty">
      <DishIcon size={22} />
    </span>
  )
}

function RecipeDetail({ id }: { id: number }) {
  const [recipe, setRecipe] = useState<Loadable<Recipe>>({ state: 'loading' })

  const load = () => {
    setRecipe({ state: 'loading' })
    return getRecipe(id).then((r) => setRecipe(fromResult(r)))
  }

  useEffect(() => {
    let current = true
    getRecipe(id).then((r) => current && setRecipe(fromResult(r)))
    return () => {
      current = false
    }
  }, [id])

  return (
    <main className="screen recipe has-tab-bar">
      <BackLink />
      {recipe.state === 'loading' && <p className="body muted">Getting the recipe…</p>}
      {recipe.state === 'problem' && <Problem problem={recipe.problem} onRetry={load} />}
      {recipe.state === 'ready' && <RecipeBody recipe={recipe.data} />}
    </main>
  )
}

function RecipeBody({ recipe }: { recipe: Recipe }) {
  return (
    <>
      <RecipeCard
        kicker={recipe.serves ? `Recipe · Serves ${recipe.serves}` : 'Recipe'}
        title={recipe.title}
        photo={recipe.image}
      >
        <div className="recipe__facts">
          {recipe.minutes !== null && <Tag>{recipe.minutes} min</Tag>}
          {recipe.diet.map((d) => (
            <span key={d}>· {d}</span>
          ))}
        </div>
      </RecipeCard>

      <section className="recipe__section">
        <h2 className="label">Ingredients</h2>
        <ul className="recipe__ingredients">
          {recipe.ingredients.map((i, n) => (
            <li key={n} className="item">
              {i.text}
            </li>
          ))}
        </ul>
      </section>

      {recipe.equipment.length > 0 && (
        <section className="recipe__section">
          <h2 className="label">You'll need</h2>
          <p className="body">{recipe.equipment.join(', ')}</p>
        </section>
      )}

      <section className="recipe__section">
        <h2 className="label">Method</h2>
        <ol className="recipe__steps">
          {recipe.steps.map((s, n) => (
            <li key={n} className="body">
              {s}
            </li>
          ))}
        </ol>
      </section>

      <StickyNote title="Coming soon">Saving recipes and adding them to your plan arrive with sign-in.</StickyNote>

      <p className="small muted">
        {recipe.source ? (
          <>
            Recipe from{' '}
            <a href={recipe.source.url} target="_blank" rel="noreferrer">
              {recipe.source.name}
            </a>
            , via{' '}
          </>
        ) : (
          'Recipe from '
        )}
        <a href="https://spoonacular.com/food-api" target="_blank" rel="noreferrer">
          spoonacular
        </a>
        .
      </p>
    </>
  )
}

function BackLink() {
  return (
    <a
      className="recipe__back"
      href="/recipes"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        navigate('recipes')
      }}
    >
      ‹ All recipes
    </a>
  )
}

const problemText: Record<RecipeProblem, string> = {
  'not-set-up': '',
  limit: "We've looked up lots of recipes today. Try again tomorrow.",
  'not-found': "We couldn't find that recipe. Go back and pick another.",
  unavailable: "We couldn't reach the recipe library. Check your signal and try again.",
}

function Problem({ problem, onRetry }: { problem: RecipeProblem; onRetry: () => void }) {
  if (problem === 'not-set-up') {
    return (
      <StickyNote title="Recipes are nearly here">
        Recipe search switches on once the Spoonacular key is added to Cloudflare.
      </StickyNote>
    )
  }
  return (
    <div className="recipes__problem">
      <Warning>{problemText[problem]}</Warning>
      {problem === 'unavailable' && <Button onClick={onRetry}>Try again</Button>}
    </div>
  )
}

function Credit() {
  return (
    <p className="small muted">
      Recipes from{' '}
      <a href="https://spoonacular.com/food-api" target="_blank" rel="noreferrer">
        spoonacular
      </a>
      .
    </p>
  )
}

type Loadable<T> = { state: 'loading' } | { state: 'ready'; data: T } | { state: 'problem'; problem: RecipeProblem }

function fromResult<T>(r: ApiResult<T>): Loadable<T> {
  return r.ok ? { state: 'ready', data: r.data } : { state: 'problem', problem: r.problem }
}

/** Which recipe is open, from the address. Changes when the user opens one or presses back. */
function useRecipeId(): number | null {
  const [id, setId] = useState(() => recipeIdFromPath(window.location.pathname))
  useEffect(() => {
    const update = () => setId(recipeIdFromPath(window.location.pathname))
    window.addEventListener('popstate', update)
    window.addEventListener(CHANGE, update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener(CHANGE, update)
    }
  }, [])
  return id
}
