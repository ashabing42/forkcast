import { describe, expect, it } from 'vitest'
import { foodKey, plural } from './foods'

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

describe('foodKey: one name for the same food, so the list adds it up', () => {
  it('treats one and more than one as the same food', () => {
    expect(foodKey('Garlic cloves')).toBe('garlic clove')
    expect(foodKey('garlic clove')).toBe('garlic clove')
    expect(foodKey('Eggs')).toBe('egg')
    expect(foodKey('tomatoes')).toBe('tomato')
  })

  it('drops notes in brackets and after a comma', () => {
    expect(foodKey('chickpeas (1 tin), drained')).toBe('chickpeas')
    expect(foodKey('chopped tomatoes (1 tin)')).toBe('chopped tomatoes')
    expect(foodKey('chicken thighs (skin on, bone in)')).toBe('chicken thigh')
    expect(foodKey('vegetable stock (gluten-free stock cube)')).toBe('vegetable stock')
  })

  it("knows other names for the same food, and how it's prepared isn't part of the name", () => {
    expect(foodKey('garbanzo beans')).toBe('chickpeas')
    expect(foodKey('canned diced tomatoes')).toBe('chopped tomatoes')
    expect(foodKey('Medium curry paste')).toBe('curry paste')
    expect(foodKey('finely chopped onion')).toBe('onion')
    expect(foodKey('grated parmesan (or a vegetarian hard cheese)')).toBe('parmesan')
  })

  it("keeps foods it doesn't know as they're written, minus the notes", () => {
    expect(foodKey('  Smoked   Paprika ')).toBe('smoked paprika')
    expect(foodKey('asparagus, trimmed')).toBe('asparagus')
  })

  it('never makes a double plural from a name with notes', () => {
    expect(plural('chicken thigh')).toBe('chicken thighs')
    expect(plural('chicken thighs (skin on, bone in)')).toBe('chicken thighs (skin on, bone in)')
  })
})
