import { describe, expect, it } from 'vitest'
import { plural } from './foods'

describe('plural', () => {
  it('adds s or es to one of something', () => {
    expect(plural('onion')).toBe('onions')
    expect(plural('tomato')).toBe('tomatoes')
    expect(plural('garlic clove')).toBe('garlic cloves')
  })

  it("leaves names that are already plural alone, so there's no garlic cloveses", () => {
    expect(plural('garlic cloves')).toBe('garlic cloves')
    expect(plural('eggs')).toBe('eggs')
    expect(plural('spring onions')).toBe('spring onions')
    expect(plural('tomatoes')).toBe('tomatoes')
  })
})
