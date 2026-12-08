import { useState } from 'react'
import { addDays, fromDayKey, planDays, type DayKey } from '../data/planner'

export type StartChoice = 'today' | 'tomorrow' | 'date'

/** "When are we cooking?": the start, how many days, and which days are off. */
export function useWhenCooking(now: Date, rememberedDays: number) {
  const [startChoice, setStartChoice] = useState<StartChoice>('tomorrow')
  const [pickedDate, setPickedDate] = useState<DayKey>('')
  const [length, setLength] = useState(rememberedDays)
  const [daysOff, setDaysOff] = useState<DayKey[]>([])

  const start =
    startChoice === 'today'
      ? now
      : startChoice === 'date' && pickedDate
        ? fromDayKey(pickedDate)
        : addDays(now, 1)
  const days = planDays(start, length)
  const offInRange = days.filter((d) => daysOff.includes(d))
  const daysOn = days.length - offInRange.length
  const toggleDay = (day: DayKey) =>
    setDaysOff((off) => (off.includes(day) ? off.filter((d) => d !== day) : [...off, day]))

  const problem =
    startChoice === 'date' && !pickedDate
      ? 'Pick a date, or choose Today or Tomorrow.'
      : daysOn === 0
        ? 'Switch on at least one day.'
        : null

  return {
    now,
    startChoice,
    setStartChoice,
    pickedDate,
    setPickedDate,
    length,
    setLength,
    start,
    days,
    offInRange,
    daysOn,
    toggleDay,
    problem,
  }
}

export type WhenCooking = ReturnType<typeof useWhenCooking>
