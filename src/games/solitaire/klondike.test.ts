import { describe, expect, it } from 'vitest'
import { seededRandom } from '@/exercises/random'
import { canAutoFinish, canPlace, deal, draw, move, stepToFoundation, won, type Card, type State } from './klondike'

const c = (suit: Card['suit'], rank: number, up = true): Card => ({ suit, rank, up })
const empty = (): State => ({ stock: [], waste: [], foundations: [[], [], [], []], tableau: [[], [], [], [], [], [], []] })

describe('Klondike', () => {
  it('teilt 28 Karten auf 7 Stapel aus, je oberste offen, 24 im Stapel', () => {
    const s = deal(seededRandom(1))
    expect(s.tableau.map((p) => p.length)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(s.tableau.every((p) => p.at(-1)!.up && p.slice(0, -1).every((x) => !x.up))).toBe(true)
    expect(s.stock).toHaveLength(24)
  })

  it('ziehen und zurücklegen', () => {
    let s = deal(seededRandom(2))
    for (let i = 0; i < 24; i++) s = draw(s)!
    expect(s.waste).toHaveLength(24)
    s = draw(s)!
    expect(s.stock).toHaveLength(24)
    expect(s.stock.every((x) => !x.up)).toBe(true)
  })

  it('Spalten: abwechselnde Farbe, absteigend; leere Spalte nur König', () => {
    const s = empty()
    s.tableau[0] = [c('Spades', 8)]
    expect(canPlace(s, [c('Hearts', 7)], { kind: 'tableau', index: 0 })).toBe(true)
    expect(canPlace(s, [c('Clubs', 7)], { kind: 'tableau', index: 0 })).toBe(false)
    expect(canPlace(s, [c('Hearts', 12)], { kind: 'tableau', index: 1 })).toBe(false)
    expect(canPlace(s, [c('Hearts', 13)], { kind: 'tableau', index: 1 })).toBe(true)
  })

  it('verschiebt Folgen und deckt die darunterliegende Karte auf', () => {
    const s = empty()
    s.tableau[0] = [c('Clubs', 2, false), c('Spades', 8), c('Hearts', 7)]
    s.tableau[1] = [c('Diamond', 9)]
    const n = move(s, { kind: 'tableau', index: 0, from: 1 }, { kind: 'tableau', index: 1 })!
    expect(n.tableau[1]!.map((x) => x.rank)).toEqual([9, 8, 7])
    expect(n.tableau[0]).toEqual([c('Clubs', 2, true)])
  })

  it('legt sich am Ende selbst ab', () => {
    let s = empty()
    for (let r = 13; r >= 1; r--) for (let i = 0; i < 4; i++) s.tableau[i]!.push(c(['Hearts', 'Diamond', 'Clubs', 'Spades'][i] as Card['suit'], r))
    expect(canAutoFinish(s)).toBe(true)
    for (let k = 0; k < 52; k++) s = stepToFoundation(s)!
    expect(won(s)).toBe(true)
  })
})
