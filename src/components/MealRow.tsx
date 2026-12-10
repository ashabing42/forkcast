import type { ReactNode } from 'react'
import { Link } from '../navigation/Link'
import { DishImage } from './DishImage'
import { DishIcon, MoreIcon } from './icons'
import './MealRow.css'

type MealRowProps = {
  /** "Dinner · 35 min" */
  kicker: string
  name: string
  /** A prep note shows in deep coral. */
  prep?: string
  /** Extra bits after the name, like a "Just swapped" tag. */
  children?: ReactNode
  /** Opens what you can do with the meal: swap it, move it to another day, or skip it. */
  onChange?: () => void
  /** Where tapping the dish goes: its recipe page (/meal/curry). */
  recipePath?: string
  /** Web address of the dish photo. Without one, the grey placeholder shows. */
  photo?: string | null
}

/** One meal in Your plan: thumbnail, meal and time, dish name, an optional prep note and a button to change it. */
export function MealRow({ kicker, name, prep, children, onChange, recipePath, photo }: MealRowProps) {
  return (
    <li className="meal-row">
      <DishImage
        className="meal-row__thumb meal-row__thumb--photo"
        src={photo}
        fallback={
          <div className="meal-row__thumb" role="img" aria-label="Photo of the dish">
            <DishIcon size={26} strokeWidth={1.4} />
          </div>
        }
      />
      <div className="meal-row__text">
        <span className="meal-row__kicker">{kicker}</span>
        <h3 className="meal-row__name">
          {recipePath ? (
            <Link to="meal" path={recipePath} className="meal-row__open">
              {name}
            </Link>
          ) : (
            name
          )}
        </h3>
        {prep && <span className="meal-row__prep">Prep: {prep.charAt(0).toLowerCase() + prep.slice(1)}</span>}
        {children}
      </div>
      {onChange && (
        <button type="button" className="meal-row__swap" aria-label={`Change ${name}`} onClick={onChange}>
          <MoreIcon />
        </button>
      )}
    </li>
  )
}
