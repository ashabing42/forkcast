import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { freshProgress, saveProgress } from '../data/cook'
import { fetchOnline, forgetOnline } from '../data/onlineRecipes'
import { readSavedPlan, savePlan } from '../data/planner'
import { emptyListState, saveListState } from '../data/shoppingList'
import { dinnersFrom } from '../test/plans'
import { Home } from './Home'

const wednesday = new Date(2026, 11, 2)
// Dinners from Wednesday: curry, stir-fry, bolognese.
const plan = dinnersFrom(wednesday, ['curry', 'stir-fry', 'bolognese'])

afterEach(() => window.localStorage.clear())

describe('Home: tonight', () => {
  it("shows today's date and tonight's dinner", () => {
    render(<Home plan={plan} today={wednesday} />)
    expect(screen.getByText('Wednesday 2 December')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: "What's cooking?" })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
    expect(screen.getByText('On the menu tonight · 7:30 pm')).toBeInTheDocument()
    expect(screen.getByText('70 min')).toBeInTheDocument()
  })

  it('has one coral main action and outline buttons for the rest', () => {
    render(<Home plan={plan} today={wednesday} />)
    expect(screen.getByRole('link', { name: 'Start cooking' })).toHaveClass('button--primary')
    expect(screen.getByRole('link', { name: 'Start cooking' })).toHaveAttribute('href', '/cook/curry')
    expect(screen.getByRole('button', { name: 'Skip tonight' })).toHaveClass('button--secondary')
    expect(screen.getByRole('link', { name: 'Shopping list' })).toHaveClass('button--secondary')
    expect(screen.getByRole('link', { name: 'Shopping list' })).toHaveAttribute('href', '/list')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })

  it('has no Settings button: Settings live in Account now', () => {
    render(<Home plan={plan} today={wednesday} />)
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()
  })

  it("shows tonight's prep for tomorrow as a red reminder", () => {
    render(<Home plan={plan} today={wednesday} />)
    const reminder = screen.getAllByRole('note').find((n) => n.textContent?.startsWith('Before bed'))
    expect(reminder).toHaveTextContent(
      "Before bed: for tomorrow's beef & broccoli stir-fry: move the beef to the fridge the night before.",
    )
    expect(reminder).toHaveClass('warning')
  })

  it('asks you to make a plan when nothing is planned', () => {
    render(<Home plan={null} today={wednesday} />)
    expect(screen.getByRole('heading', { name: 'Nothing planned yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make my first plan' })).toHaveClass('button--primary')
    expect(screen.getByRole('link', { name: 'Add recipes I already like' })).toHaveClass('button--secondary')
    expect(screen.queryByRole('link', { name: 'Start cooking' })).not.toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('says Carry on cooking when you left cook mode part-way', () => {
    saveProgress({ ...freshProgress('curry'), stage: 'step', step: 2 })
    render(<Home plan={plan} today={wednesday} />)
    expect(screen.getByRole('link', { name: 'Carry on cooking' })).toHaveClass('button--primary')
  })

  it('skips tonight: the curry moves to tomorrow and shows as next up, with Undo', () => {
    savePlan(plan)
    render(<Home plan={plan} today={wednesday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip tonight' }))

    expect(screen.getByRole('status')).toHaveTextContent("Tonight's skipped.")
    expect(screen.getByRole('status')).toHaveTextContent('Your chickpea & spinach curry moves to tomorrow')
    expect(screen.getByText('You skipped tonight: the chickpea & spinach curry moved to tomorrow.')).toBeInTheDocument()
    const nextUp = screen.getByRole('region', { name: 'Next up on the menu' })
    expect(nextUp).toHaveTextContent('Tomorrow, Thursday 3 December')
    expect(within(nextUp).getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Start cooking' })).not.toBeInTheDocument()
    // With nothing to cook tonight, the shopping list is the main action.
    expect(screen.getByRole('link', { name: 'Shopping list' })).toHaveClass('button--primary')
    expect(readSavedPlan()?.length).toBe(4)
    // Prep moves with its meal: tonight's note is for the curry now.
    const notes = screen.getAllByRole('note')
    expect(notes[0]).toHaveTextContent("Before bed: for tomorrow's chickpea & spinach curry: soak the chickpeas the night before.")
    // The mince keeps until Friday, but the bolognese can't be fitted in before then.
    expect(notes[1]).toHaveTextContent(
      'Your beef mince needs using by Friday. Move the spaghetti bolognese earlier, freeze it, or let it go.',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByText('On the menu tonight · 7:30 pm')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
    expect(readSavedPlan()?.length).toBe(3)
  })

  it('shows the first meal as next up when the plan starts tomorrow', () => {
    const tuesday = new Date(2026, 11, 1)
    render(<Home plan={plan} today={tuesday} />)
    expect(screen.getByText('Nothing planned tonight. Your plan starts tomorrow.')).toBeInTheDocument()
    const nextUp = screen.getByRole('region', { name: 'Next up on the menu' })
    expect(nextUp).toHaveTextContent('Tomorrow, Wednesday 2 December')
    expect(nextUp).toHaveTextContent('Next up on the menu · 7:30 pm')
    expect(within(nextUp).getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
    // The curry is in the big card, so the rest of the plan starts with the stir-fry.
    expect(screen.queryByRole('region', { name: 'Wednesday 2' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Thursday 3' })).toHaveTextContent('Beef & broccoli stir-fry')
  })

  it('shows the next meal, with its day, on a day off', () => {
    const withDayOff = dinnersFrom(wednesday, ['curry', '', 'bolognese'])
    render(<Home plan={withDayOff} today={new Date(2026, 11, 3)} />)
    expect(screen.getByText('Nothing planned tonight. Enjoy the night off.')).toBeInTheDocument()
    const nextUp = screen.getByRole('region', { name: 'Next up on the menu' })
    expect(nextUp).toHaveTextContent('Tomorrow, Friday 4 December')
    expect(within(nextUp).getByRole('heading', { name: 'Spaghetti bolognese' })).toBeInTheDocument()
  })

  it('hides Skip tonight once it is cooked', () => {
    window.localStorage.setItem('forkcast:cooked', JSON.stringify(['2026-12-02|curry']))
    render(<Home plan={plan} today={wednesday} />)
    expect(screen.queryByRole('button', { name: 'Skip tonight' })).not.toBeInTheDocument()
  })
})

describe('Home: plan done', () => {
  it('asks for a new plan once the last day has gone by', () => {
    render(<Home plan={plan} today={new Date(2026, 11, 5)} />)
    expect(screen.getByRole('heading', { name: "That's the plan done" })).toBeInTheDocument()
    expect(screen.getByText(/Your last plan has finished/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make a new plan' })).toHaveClass('button--primary')
    expect(screen.getByRole('link', { name: 'Make a new plan' })).toHaveAttribute('href', '/new-plan')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
    // Not the first-time wording.
    expect(screen.queryByRole('link', { name: 'Make my first plan' })).not.toBeInTheDocument()
  })

  it('asks for a new plan once everything left on it is cooked, even with days to go', () => {
    window.localStorage.setItem(
      'forkcast:cooked',
      JSON.stringify(['2026-12-02|curry', '2026-12-03|stir-fry', '2026-12-04|bolognese']),
    )
    render(<Home plan={plan} today={new Date(2026, 11, 3)} />)
    expect(screen.getByRole('heading', { name: "That's the plan done" })).toBeInTheDocument()
    expect(screen.getByText(/You've cooked everything on your plan/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Start cooking' })).not.toBeInTheDocument()
  })

  it('keeps the plan while a meal is still to cook', () => {
    window.localStorage.setItem('forkcast:cooked', JSON.stringify(['2026-12-02|curry', '2026-12-03|stir-fry']))
    render(<Home plan={plan} today={new Date(2026, 11, 3)} />)
    expect(screen.queryByRole('heading', { name: "That's the plan done" })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Friday 4' })).toHaveTextContent('Spaghetti bolognese')
  })
})

describe('Home: coming up', () => {
  const thursday = new Date(2026, 11, 3)
  const week = dinnersFrom(thursday, ['curry', 'stir-fry', '', 'bolognese'])

  it("shows the planned days after tonight's meal", () => {
    render(<Home plan={week} today={thursday} />)
    expect(screen.getByRole('heading', { name: 'Coming up' })).toBeInTheDocument()
    expect(screen.getByText('Thu 3 → Sun 6 (4 days)')).toBeInTheDocument()
    expect(screen.getByText(/3 of 4 days planned/)).toBeInTheDocument()
    // Tonight's curry is in the big card, not repeated below.
    expect(screen.queryByRole('region', { name: 'Thursday 3' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Friday 4' })).toHaveTextContent('Beef & broccoli stir-fry')
    expect(screen.queryByRole('region', { name: 'Saturday 5' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Sunday 6' })).toHaveTextContent('Spaghetti bolognese')
  })

  it('swaps a meal and says so', () => {
    render(<Home plan={week} today={thursday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Beef & broccoli stir-fry' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Swap for another meal' }))
    expect(screen.queryByRole('heading', { name: 'Beef & broccoli stir-fry' })).not.toBeInTheDocument()
    expect(screen.getByText('Just swapped')).toBeInTheDocument()
  })

  it('skips a meal: the rest move on a day and the plan gets longer, with Undo', () => {
    render(<Home plan={week} today={thursday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Beef & broccoli stir-fry' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Skip this meal' }))
    expect(screen.getByRole('status')).toHaveTextContent('Skipped dinner on Friday 4.')
    expect(screen.getByRole('status')).toHaveTextContent('the plan now ends Monday 7')
    expect(screen.getByText('Thu 3 → Mon 7 (5 days)')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Friday 4' })).toHaveTextContent('Skipped: the beef & broccoli stir-fry moved on')
    expect(readSavedPlan()?.length).toBe(5)

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('region', { name: 'Friday 4' })).toHaveTextContent('Beef & broccoli stir-fry')
    expect(readSavedPlan()?.length).toBe(4)
  })

  it('moves a meal to another day', () => {
    render(<Home plan={week} today={thursday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Beef & broccoli stir-fry' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Move to another day' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Sunday 6/ }))
    expect(screen.getByRole('region', { name: 'Sunday 6' })).toHaveTextContent('Beef & broccoli stir-fry')
    expect(screen.getByRole('region', { name: 'Friday 4' })).toHaveTextContent('Spaghetti bolognese')
    expect(screen.getByRole('status')).toHaveTextContent('Moved to Sunday 6.')
  })

  it('does not offer a swap once shopping has started', () => {
    saveListState({ ...emptyListState(week), ticked: ['onion|count'] })
    render(<Home plan={week} today={thursday} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Beef & broccoli stir-fry' }))
    const sheet = screen.getByRole('dialog')
    expect(sheet).toHaveTextContent('not swapped')
    expect(within(sheet).queryByRole('button', { name: 'Swap for another meal' })).not.toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: 'Move to another day' })).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: 'Skip this meal' })).toBeInTheDocument()
  })

  it('leaves out days gone by', () => {
    render(<Home plan={week} today={new Date(2026, 11, 4)} />)
    expect(screen.queryByRole('region', { name: 'Thursday 3' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Change Chickpea & spinach curry' })).not.toBeInTheDocument()
  })

  it('offers a new plan', () => {
    render(<Home plan={week} today={thursday} />)
    expect(screen.getByRole('link', { name: 'New plan' })).toHaveAttribute('href', '/new-plan')
  })
})

describe('Home: tapping a meal', () => {
  it('opens its recipe page, not cook mode', () => {
    const thursday = new Date(2026, 11, 3)
    render(<Home plan={dinnersFrom(thursday, ['curry', 'stir-fry'])} today={thursday} />)
    expect(screen.getByRole('link', { name: 'Beef & broccoli stir-fry' })).toHaveAttribute('href', '/meal/stir-fry')
  })
})

describe("Home: tonight's recipe from our library didn't come", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    forgetOnline()
  })

  it("says the day's look-ups are used up, instead of waiting forever", async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ problem: 'limit' }), { status: 429 })))
    await fetchOnline(['sp:716429'])
    render(<Home plan={dinnersFrom(wednesday, ['sp:716429'])} today={wednesday} />)
    expect(screen.getByRole('heading', { name: "Tonight's recipe didn't load" })).toBeInTheDocument()
    expect(screen.getByText('Back tomorrow')).toBeInTheDocument()
    // A recipe that won't load is a problem: red, not a sticky note.
    expect(screen.getByText('Back tomorrow').closest('.warning')).not.toBeNull()
    expect(screen.getByText(/used up today's look-ups/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Start cooking' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Skip tonight' })).toBeInTheDocument()
  })

  it('blames the signal only when the library could not be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))))
    await fetchOnline(['sp:716429'])
    render(<Home plan={dinnersFrom(wednesday, ['sp:716429'])} today={wednesday} />)
    expect(screen.getByText(/Check your connection/)).toBeInTheDocument()
  })
})

describe('Home: prep for the sample recipes', () => {
  it("reminds you the night before to soak the chickpeas for the sample curry", () => {
    render(<Home plan={dinnersFrom(wednesday, ['starter:egg-fried-rice', 'starter:chickpea-spinach-curry'])} today={wednesday} />)
    const reminder = screen.getAllByRole('note').find((n) => n.textContent?.startsWith('Before bed'))
    expect(reminder).toHaveTextContent("Before bed: for tomorrow's chickpea & spinach curry: soak the chickpeas the night before.")
  })
})
