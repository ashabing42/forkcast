import type { ReactNode } from 'react'
import { DishImage } from './DishImage'
import { PhotoPlaceholder } from './PhotoPlaceholder'
import './RecipeCard.css'

type RecipeCardProps = {
  /** The small uppercase line above the dish name. */
  kicker: string
  title: string
  children?: ReactNode
  /** Leave room for a photo (the grey placeholder until there is one). Off for the "nothing planned" card. */
  withPhoto?: boolean
  /** Web address of the dish photo. Without one, the grey placeholder shows instead. */
  photo?: string | null
  tilt?: 'left' | 'right'
}

/** The old-fashioned recipe card on lined paper: the hero of the Tonight screen. */
export function RecipeCard({ kicker, title, children, withPhoto = true, photo, tilt = 'right' }: RecipeCardProps) {
  return (
    <article className={`recipe-card recipe-card--${tilt} ${withPhoto ? '' : 'recipe-card--no-photo'}`.trim()}>
      {withPhoto && <DishImage className="recipe-card__photo" src={photo} eager fallback={<PhotoPlaceholder />} />}
      <div className="recipe-card__paper">
        <span className="recipe-card__kicker">{kicker}</span>
        <h2 className="recipe-card__title">{title}</h2>
        {children}
      </div>
    </article>
  )
}
