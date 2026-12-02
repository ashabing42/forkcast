import type { ReactNode } from 'react'
import { DishIcon, SwapIcon } from './icons'
import './MealRow.css'

type MealRowProps = {
  /** "Dinner · 35 min" */
  kicker: string
  name: string
  /** A prep note shows in deep coral. */
  prep?: string
  /** Extra bits after the name, like a "Just swapped" tag. */
  children?: ReactNode
  onSwap?: () => void
}

/** One meal in Your plan: thumbnail, meal and time, dish name, an optional prep note and a swap button. */
export function MealRow({ kicker, name, prep, children, onSwap }: MealRowProps) {
  return (
    <li className="meal-row">
      <div className="meal-row__thumb" role="img" aria-label="Photo of the dish">
        <DishIcon size={26} strokeWidth={1.4} />
      </div>
      <div className="meal-row__text">
        <span className="meal-row__kicker">{kicker}</span>
        <h3 className="meal-row__name">{name}</h3>
        {prep && <span className="meal-row__prep">Prep: {prep.charAt(0).toLowerCase() + prep.slice(1)}</span>}
        {children}
      </div>
      {onSwap && (
        <button type="button" className="meal-row__swap" aria-label={`Swap ${name}`} onClick={onSwap}>
          <SwapIcon />
        </button>
      )}
    </li>
  )
}
