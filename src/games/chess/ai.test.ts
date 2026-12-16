import { describe, expect, it } from 'vitest'
import { seededRandom } from '@/exercises/random'
import { bestMove } from './ai'

describe('Schach-Computer', () => {
  it('findet ein Matt in einem Zug (Mittel)', () => {
    // Weiß: Kh1 Dg5? einfacher: Grundreihenmatt Ta1-a8
    const m = bestMove('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'medium', seededRandom(1))
    expect(m?.san).toBe('Ra8#')
  })
  it('schlägt eine freie Dame', () => {
    const m = bestMove('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1', 'medium', seededRandom(1))
    expect(m?.san).toBe('Rxd5')
  })
})
