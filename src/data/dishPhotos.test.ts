import { describe, expect, it } from 'vitest'
import { allDishPhotos } from './dishPhotos'
import { suggestedRecipes } from './recipeBook'
import { starterRecipes } from './starterRecipes'

describe('dish photos', () => {
  it('gives every suggestion a photo', () => {
    for (const r of suggestedRecipes) expect(r.image, r.id).toBeTruthy()
  })

  it('gives every starter recipe a photo', () => {
    for (const r of starterRecipes) expect(r.image, r.slug).toBeTruthy()
  })

  it('credits every photo to someone, with its page', () => {
    for (const [key, p] of Object.entries(allDishPhotos)) {
      expect(p.by, key).not.toBe('')
      expect(p.page, key).toMatch(/^https:\/\/unsplash\.com\//)
    }
  })
})
