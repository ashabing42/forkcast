import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { freshProgress, saveProgress } from '../data/cook'
import { sampleTonight } from '../data/tonight'
import { Tonight } from './Tonight'

const wednesday = new Date(2026, 11, 2)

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
    expect(screen.getByRole('link', { name: 'Skip tonight' })).toHaveClass('button--secondary')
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
})
