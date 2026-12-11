import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { setAccountForTests } from '../data/account'
import { allOwnRecipes } from '../data/ownRecipes'
import { buildPlan } from '../data/planner'
import { buildShoppingList, planRecipe } from '../data/shoppingList'
import { starterRecipes } from '../data/starterRecipes'

const signedIn = { available: true, ready: true, user: { name: 'Aisling', email: 'a@example.com' } }

const click = (name: string | RegExp) =>
  act(() => {
    fireEvent.click(screen.getByRole('button', { name }))
  })
const title = () => screen.getByRole('heading', { level: 1 }).textContent

beforeEach(() => {
  act(() => setAccountForTests(signedIn))
  window.history.replaceState(null, '', '/recipes')
})
afterEach(() => {
  act(() => setAccountForTests({ available: false, ready: true, user: null }))
  vi.unstubAllGlobals()
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('Adding your own recipe', () => {
  it('reads a recipe from a link, lets you check it, and saves it to My recipes', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          title: 'Weeknight chilli',
          serves: null,
          minutes: 45,
          ingredients: ['500g beef mince', '1 x 400g tin kidney beans', '1 tsp chilli powder'],
          steps: ['Brown the mince in a large pan.', 'Add the beans and simmer for 30 minutes.'],
          mealHint: 'Dinner',
          image: null,
          source: { name: 'Good Food Site', url: 'https://goodfood.example/chilli' },
        }),
        { status: 200 },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    click(/Add a recipe/)
    expect(title()).toBe('Add a recipe')
    expect(screen.queryByText('Coming soon', { selector: '.sticky-note__title' })).not.toBeInTheDocument()
    click(/Paste a link/)
    fireEvent.change(screen.getByLabelText('Recipe link'), { target: { value: 'goodfood.example/chilli' } })
    click('Get the recipe')
    await waitFor(() => expect(title()).toBe('Check your recipe'))
    expect(String(fetchMock.mock.calls[0]?.[0 as never])).toBe('/api/import?url=' + encodeURIComponent('https://goodfood.example/chilli'))

    // What we read, and how each ingredient will be counted.
    expect(screen.getByLabelText('Name')).toHaveValue('Weeknight chilli')
    expect(screen.getByText("We couldn't find this on the recipe. Please check it.")).toBeInTheDocument()
    expect(screen.getByText('400 g · kidney beans')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dinner' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Vegetarian' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Gluten free' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Hob' })).toHaveAttribute('aria-pressed', 'true')

    // Serves 4, not 2.
    click('One more person')
    click('One more person')
    click('Save to My recipes')
    expect(screen.getByText('Saved to My recipes.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Weeknight chilli' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Good Food Site' })).toHaveAttribute('href', 'https://goodfood.example/chilli')

    const [saved] = allOwnRecipes()
    expect(saved).toMatchObject({ title: 'Weeknight chilli', serves: 4, minutes: 45, meals: ['dinner'], needs: ['Hob'] })
    expect(saved.ingredients[1]).toMatchObject({ name: 'kidney beans', amount: 400, unit: 'g' })

    // Yours come first on My recipes.
    act(() => {
      fireEvent.click(screen.getByRole('link', { name: 'My recipes' }))
    })
    expect(screen.getByText(`1 of yours, and ${starterRecipes.length} samples`)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /min/ })[0]).toHaveTextContent('Weeknight chilli')
  })

  it('offers another way in when a link has no recipe, keeping the link', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ problem: 'not-a-recipe' }), { status: 422 })))
    window.history.replaceState(null, '', '/recipes/add-link')
    render(<App />)
    fireEvent.change(screen.getByLabelText('Recipe link'), { target: { value: 'https://blog.example/post' } })
    click('Get the recipe')
    expect(await screen.findByText("We couldn't find a recipe on that page.")).toBeInTheDocument()
    click('Paste the recipe instead')
    expect(title()).toBe('Paste or type it')
    fireEvent.change(screen.getByLabelText('The recipe'), { target: { value: 'Toast\n2 slices bread\nToast the bread.' } })
    click('Sort it out')
    expect(screen.getByText('From blog.example. We keep the link with the recipe.')).toBeInTheDocument()
  })

  it('asks one question at a time in step by step', () => {
    window.history.replaceState(null, '', '/recipes/add-steps')
    render(<App />)
    expect(title()).toBe("What's it called?")
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Recipe name'), { target: { value: 'Porridge' } })
    click('Next')
    expect(title()).toBe('How many people does it serve?')
    click('One fewer person')
    click('Next')
    expect(title()).toBe("What's the first ingredient, and how much?")
    fireEvent.change(screen.getByLabelText('First ingredient'), { target: { value: '50g rolled oats' } })
    expect(screen.getByText("We'll count it as 50 g of rolled oats.")).toBeInTheDocument()
    click('Add this ingredient')
    expect(title()).toBe("What's the next ingredient?")
    fireEvent.change(screen.getByLabelText('Next ingredient'), { target: { value: '200 ml milk' } })
    click('Next')
    expect(title()).toBe("What's the first step?")
    fireEvent.change(screen.getByLabelText('Step 1'), { target: { value: 'Simmer the oats and milk in a pan for 5 minutes.' } })
    click('Next')
    expect(title()).toBe('Any equipment needed?')
    expect(screen.getByRole('button', { name: 'Hob' })).toHaveAttribute('aria-pressed', 'true')
    click('Next')
    fireEvent.change(screen.getByLabelText('Minutes, start to finish'), { target: { value: '10' } })
    click('Next')
    expect(title()).toBe('Does anything need doing ahead?')
    click('Check the recipe')
    expect(title()).toBe('Check your recipe')
    expect(screen.getByRole('button', { name: 'Breakfast' })).toHaveAttribute('aria-pressed', 'true')
    click('Save to My recipes')
    expect(allOwnRecipes()[0]).toMatchObject({
      title: 'Porridge',
      serves: 1,
      minutes: 10,
      ingredients: [
        { name: 'rolled oats', amount: 50, unit: 'g' },
        { name: 'milk', amount: 200, unit: 'ml' },
      ],
    })
  })

  it('lets you change a recipe, or delete it and undo', () => {
    window.history.replaceState(null, '', '/recipes/add-text')
    render(<App />)
    fireEvent.change(screen.getByLabelText('The recipe'), {
      target: { value: 'Beans on toast\nServes 1\nIngredients\n1 tin baked beans\n2 slices bread\nMethod\nHeat the beans in a pan.\nToast the bread.' },
    })
    click('Sort it out')
    click('Save to My recipes')
    click('Change this recipe')
    expect(title()).toBe('Change your recipe')
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Cheesy beans on toast' } })
    click('Save changes')
    expect(screen.getByText('Changes saved.')).toBeInTheDocument()
    expect(allOwnRecipes()).toHaveLength(1)
    click('Delete this recipe')
    click('Yes, delete it')
    expect(window.location.pathname).toBe('/recipes')
    expect(screen.getByText('Deleted Cheesy beans on toast.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Cheesy beans/ })).not.toBeInTheDocument()
    click('Undo')
    expect(screen.getByRole('link', { name: /Cheesy beans/ })).toBeInTheDocument()
  })

  it('makes recipes the planner and shopping list can scale', () => {
    window.history.replaceState(null, '', '/recipes/add-text')
    render(<App />)
    fireEvent.change(screen.getByLabelText('The recipe'), {
      target: { value: 'Big rice\nServes 4\nIngredients\n2 cups basmati rice\nMethod\nBoil the rice in a pan.' },
    })
    click('Sort it out')
    click('Save to My recipes')
    const plan = buildPlan(new Date(2026, 11, 7), { days: 1, meals: ['dinner'], mix: 'mine' }, [], 2)
    const id = plan.days[0].meals[0].recipeId
    expect(id).toMatch(/^own-/)
    const rice = buildShoppingList(plan, planRecipe, 2).find((l) => l.food === 'basmati rice')
    // 2 cups is 370 g for 4 people, so 185 g for 2 (rounded up to buy).
    expect(rice?.amount).toBe('190 g')
  })
})
