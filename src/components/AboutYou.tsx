// The answers from getting started, as pickers. Used by the getting-started questions and by Settings,
// so they always look and work the same.
import { useId } from 'react'
import { dietOptions, equipmentOptions, type Diet, type Equipment } from '../data/preferences'
import { Chip } from './Chip'
import './AboutYou.css'

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

/** Vegetarian, vegan and so on: pick any that apply, or none. */
export function DietChips({ value, onChange, label }: { value: Diet[]; onChange: (d: Diet[]) => void; label: string }) {
  return (
    <div className="about-you__chips" role="group" aria-label={label}>
      {dietOptions.map((d) => (
        <Chip key={d} picked={value.includes(d)} onClick={() => onChange(toggle(value, d))}>
          {d}
        </Chip>
      ))}
    </div>
  )
}

/** Allergies and foods you'd rather not eat, in your own words. */
export function AvoidField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const id = useId()
  return (
    <div className="about-you__field">
      <label htmlFor={id} className="about-you__field-label">
        Anything else to leave out?
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder="Allergies or foods you don't eat, like peanuts"
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

/** Oven, hob, air fryer and so on. */
export function EquipmentChips({
  value,
  onChange,
  label,
}: {
  value: Equipment[]
  onChange: (e: Equipment[]) => void
  label: string
}) {
  return (
    <div className="about-you__chips" role="group" aria-label={label}>
      {equipmentOptions.map((e) => (
        <Chip key={e} picked={value.includes(e)} onClick={() => onChange(toggle(value, e))}>
          {e}
        </Chip>
      ))}
    </div>
  )
}
