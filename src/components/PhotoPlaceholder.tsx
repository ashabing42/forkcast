import { DishIcon } from './icons'
import './PhotoPlaceholder.css'

/** Plain grey stand-in for a dish photo until there is one. Never tinted. */
export function PhotoPlaceholder() {
  return (
    <div className="photo-placeholder" role="img" aria-label="Photo of the dish">
      <DishIcon />
      <span className="photo-placeholder__label">Dish photo</span>
    </div>
  )
}
