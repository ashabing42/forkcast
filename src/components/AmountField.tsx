import { useId, useState } from 'react'
import { amountUnits, likelyUnit, toAmount, type AmountUnitId, type PantryAmount } from '../data/pantry'
import { Chip } from './Chip'
import './AmountField.css'

type AmountFieldProps = {
  /** The food, so the likely unit is picked already (ml for oil, g for rice). */
  name: string
  amount?: PantryAmount
  onChange: (a: PantryAmount | undefined) => void
  label?: string
}

/** How much? A number and a unit. Used by the pantry and by cook mode's "how much is left?". */
export function AmountField({ name, amount, onChange, label = 'How much do you have?' }: AmountFieldProps) {
  const id = useId()
  const start = amount ? (amount.unit === 'count' ? 'count' : amount.unit) : likelyUnit(name)
  const [unit, setUnit] = useState<AmountUnitId>(start)
  const [value, setValue] = useState(amount ? String(amount.value) : '')
  const update = (v: string, u: AmountUnitId) => onChange(toAmount(Number(v.replace(',', '.')), u))
  return (
    <div className="amount-field">
      <label className="item" htmlFor={id}>
        {label}
      </label>
      <div className="amount-field__row">
        <input
          id={id}
          inputMode="decimal"
          value={value}
          placeholder="About…"
          autoComplete="off"
          onChange={(e) => {
            setValue(e.target.value)
            update(e.target.value, unit)
          }}
        />
      </div>
      <div className="amount-field__units" role="group" aria-label="Unit">
        {amountUnits.map((u) => (
          <Chip
            key={u.id}
            picked={unit === u.id}
            onClick={() => {
              setUnit(u.id)
              update(value, u.id)
            }}
          >
            {u.name}
          </Chip>
        ))}
      </div>
    </div>
  )
}
