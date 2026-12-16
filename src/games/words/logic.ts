import { LETTERS } from './words'

/** hit = richtige Stelle, near = kommt vor, aber woanders, miss = kommt nicht (mehr) vor. */
export type Mark = 'hit' | 'near' | 'miss'

/** Bewertet einen Versuch; doppelte Buchstaben werden nur so oft markiert, wie sie im Lösungswort vorkommen. */
export function score(guess: string, answer: string): Mark[] {
  const g = [...guess], a = [...answer]
  const marks: Mark[] = Array(LETTERS).fill('miss')
  const left = new Map<string, number>()
  g.forEach((ch, i) => {
    if (ch === a[i]) marks[i] = 'hit'
    else left.set(a[i]!, (left.get(a[i]!) ?? 0) + 1)
  })
  g.forEach((ch, i) => {
    if (marks[i] === 'hit') return
    const n = left.get(ch) ?? 0
    if (n > 0) { marks[i] = 'near'; left.set(ch, n - 1) }
  })
  return marks
}

/** Bester Stand je Buchstabe für die Bildschirmtastatur. */
export function letterStates(guesses: readonly string[], answer: string): Map<string, Mark> {
  const rank = { miss: 0, near: 1, hit: 2 }
  const m = new Map<string, Mark>()
  for (const g of guesses) score(g, answer).forEach((mark, i) => {
    const ch = [...g][i]!
    const cur = m.get(ch)
    if (!cur || rank[mark] > rank[cur]) m.set(ch, mark)
  })
  return m
}
