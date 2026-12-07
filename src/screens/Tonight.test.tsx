import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { freshProgress, saveProgress } from '../data/cook'
import { readSavedPlan, savePlan } from '../data/planner'
import { dinnersFrom } from '../test/plans'
import { sampleTonight, tonightFrom } from '../data/tonight'
import { Tonight } from './Tonight'

const wednesday = new Date(2026, 11, 2)

afterEach(() => window.localStorage.clear())

describe('Tonight', () => {
  it("shows today's date and tonight's dinner", () => {
    render(<Tonight plan={sampleTonight} today={wednesday} />)
    expect(screen.getByText('Wednesday 2 December')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
    expect(screen.getByText('On the menu tonight · 7:30 pm')).toBeInTheDocument()
    expect(screen.getByText('35 min')).toBeInTheDocument()
  })

  it('has one coral main action and outline buttons for the rest', () => {
    render(<Tonight plan={sampleTonight} today={wednesday} />)
    expect(screen.getByRole('link', { name: 'Start cooking' })).toHaveClass('button--primary')
    expect(screen.getByRole('link', { name: 'Start cooking' })).toHaveAttribute('href', '/cook/curry')
    expect(screen.getByRole('link', { name: 'See the plan' })).toHaveClass('button--secondary')
    expect(screen.getByRole('link', { name: 'See the plan' })).toHaveClass('button--secondary')
    expect(document.querySelectorAll('.button--primary')).toHaveLength(1)
  })

  it('shows prep reminders as sticky notes and use-it-soon nudges as warnings', () => {
    render(<Tonight plan={sampleTonight} today={wednesday} />)
    expect(screen.getByRole('heading', { name: 'Before bed' })).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('Use your spinach by Sunday')
  })

  it('asks you to make a plan when nothing is planned', () => {
    render(<Tonight plan={null} today={wednesday} />)
    expect(screen.getByRole('heading', { name: 'Nothing planned yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make my first plan' })).toHaveClass('button--primary')
    expect(screen.getByRole('link', { name: 'Add recipes I already like' })).toHaveClass('button--secondary')
    expect(screen.queryByRole('link', { name: 'Start cooking' })).not.toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('says Carry on cooking when you left cook mode part-way', () => {
    saveProgress({ ...freshProgress('curry'), stage: 'step', step: 2 })
    render(<Tonight plan={sampleTonight} today={wednesday} />)
    expect(screen.getByRole('link', { name: 'Carry on cooking' })).toHaveClass('button--primary')
    window.localStorage.clear()
  })

  it('always has a way to Settings', () => {
    render(<Tonight plan={null} today={wednesday} />)
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
  })

  describe('from your plan', () => {
    // Dinners from Wednesday: curry, stir-fry, bolognese.
    const plan = dinnersFrom(wednesday, ['curry', 'stir-fry', 'bolognese'])

    it("shows tonight's dinner and tonight's prep for tomorrow", () => {
      render(<Tonight plan={tonightFrom(plan, wednesday)} today={wednesday} />)
      expect(screen.getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Skip tonight' })).toHaveClass('button--secondary')
      expect(screen.getByText("For tomorrow's beef & broccoli stir-fry: move the beef to the fridge the night before.")).toBeInTheDocument()
    })

    it('skips tonight: the curry moves to tomorrow, with Undo', () => {
      savePlan(plan)
      render(<Tonight plan={tonightFrom(plan, wednesday)} today={wednesday} />)
      fireEvent.click(screen.getByRole('button', { name: 'Skip tonight' }))

      expect(screen.getByRole('status')).toHaveTextContent("Tonight's skipped.")
      expect(screen.getByRole('status')).toHaveTextContent('Your chickpea & spinach curry moves to tomorrow')
      expect(screen.getByRole('heading', { name: 'Night off' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'See the plan' })).toHaveClass('button--primary')
      expect(screen.queryByRole('link', { name: 'Start cooking' })).not.toBeInTheDocument()
      expect(readSavedPlan()?.length).toBe(4)
      // Prep moves with its meal: tonight's note is for the curry now.
      expect(screen.getByText("For tomorrow's chickpea & spinach curry: soak the chickpeas the night before.")).toBeInTheDocument()
      // The mince keeps until Friday, but the bolognese can't be fitted in before then.
      expect(screen.getByRole('note')).toHaveTextContent(
        'Your beef mince needs using by Friday. Move the spaghetti bolognese earlier, freeze it, or let it go.',
      )

      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
      expect(screen.getByRole('heading', { name: 'Chickpea & spinach curry' })).toBeInTheDocument()
      expect(readSavedPlan()?.length).toBe(3)
    })

    it('says when the plan starts tomorrow', () => {
      render(<Tonight plan={tonightFrom(plan, new Date(2026, 11, 1))} today={new Date(2026, 11, 1)} />)
      expect(screen.getByRole('heading', { name: 'Nothing planned tonight' })).toBeInTheDocument()
      expect(screen.getByText('Your plan starts tomorrow.')).toBeInTheDocument()
    })

    it('hides Skip tonight once it is cooked', () => {
      window.localStorage.setItem('forkcast:cooked', JSON.stringify(['2026-12-02|curry']))
      render(<Tonight plan={tonightFrom(plan, wednesday)} today={wednesday} />)
      expect(screen.queryByRole('button', { name: 'Skip tonight' })).not.toBeInTheDocument()
    })
  })
})
