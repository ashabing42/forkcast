import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { resetPantryForTests } from '../data/pantry'

afterEach(() => {
  cleanup()
  resetPantryForTests()
  window.sessionStorage.clear()
})
