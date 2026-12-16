import { shuffle } from '@/exercises/random'

/** 81 Zahlen zeilenweise, 0 = leer. */
export type Board = number[]

export type Difficulty = 'easy' | 'medium' | 'hard'
export const DIFFICULTIES: readonly { id: Difficulty; label: string; givens: number }[] = [
  { id: 'easy', label: 'Leicht', givens: 40 },
  { id: 'medium', label: 'Mittel', givens: 32 },
  { id: 'hard', label: 'Schwer', givens: 27 },
]

const row = (i: number) => Math.floor(i / 9)
const col = (i: number) => i % 9
const box = (i: number) => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3)

/** Darf n an Stelle i stehen, ohne Zeile, Spalte oder Block zu verletzen? */
export function fits(b: Board, i: number, n: number): boolean {
  for (let k = 0; k < 81; k++) {
    if (k !== i && b[k] === n && (row(k) === row(i) || col(k) === col(i) || box(k) === box(i))) return false
  }
  return true
}

/** Zählt Lösungen (bricht bei limit ab). Füllt b nicht dauerhaft. */
function countSolutions(b: Board, limit: number, random?: () => number, out?: Board): number {
  const i = b.indexOf(0)
  if (i < 0) { if (out) out.splice(0, 81, ...b); return 1 }
  let count = 0
  const nums = random ? shuffle(random, [1, 2, 3, 4, 5, 6, 7, 8, 9]) : [1, 2, 3, 4, 5, 6, 7, 8, 9]
  for (const n of nums) {
    if (!fits(b, i, n)) continue
    b[i] = n
    count += countSolutions(b, limit - count, random, out)
    b[i] = 0
    if (count >= limit) break
  }
  return count
}

/** Neues Rätsel mit genau einer Lösung. */
export function generate(random: () => number, difficulty: Difficulty): { puzzle: Board; solution: Board } {
  const solution: Board = Array(81).fill(0)
  countSolutions(Array(81).fill(0), 1, random, solution)
  const puzzle = [...solution]
  const target = DIFFICULTIES.find((d) => d.id === difficulty)!.givens
  let givens = 81
  for (const i of shuffle(random, [...Array(81).keys()])) {
    if (givens <= target) break
    const keep = puzzle[i]!
    puzzle[i] = 0
    if (countSolutions([...puzzle], 2) === 1) givens--
    else puzzle[i] = keep
  }
  return { puzzle, solution }
}
