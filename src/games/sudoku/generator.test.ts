import { describe, expect, it } from 'vitest'
import { seededRandom } from '@/exercises/random'
import { DIFFICULTIES, fits, generate } from './generator'

describe('Sudoku-Generator', () => {
  for (const d of DIFFICULTIES) {
    it(`${d.label}: gültige Lösung, Vorgaben passen dazu, ${d.givens} Vorgaben`, () => {
      const { puzzle, solution } = generate(seededRandom(7), d.id)
      solution.forEach((n, i) => expect(fits(solution, i, n)).toBe(true))
      puzzle.forEach((n, i) => { if (n) expect(n).toBe(solution[i]) })
      expect(puzzle.filter(Boolean).length).toBeLessThanOrEqual(d.givens + 4)
    })
  }
})
