import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { db } from '@/db/database'
import { seededRandom } from '@/exercises/random'
import { useSudokuStore } from '@/stores/sudoku'

beforeEach(async () => { setActivePinia(createPinia()); await db.delete(); await db.open() })

describe('Sudoku-Store', () => {
  it('Vorgaben sind gesperrt, Eingaben werden gespeichert und beim Öffnen fortgesetzt', async () => {
    const s = useSudokuStore()
    await s.newGame('easy', seededRandom(3))
    const given = s.grid.findIndex((n) => n !== 0)
    const free = s.grid.indexOf(0)
    s.select(given); expect(s.selected).toBeNull()
    s.select(free); await s.enter(5)
    setActivePinia(createPinia())
    const t = useSudokuStore(); await t.init()
    expect(t.grid[free]).toBe(5)
  })

  it('zeigt falsche Zahlen erst, wenn alles voll ist; Tipps lösen das Rätsel', async () => {
    const s = useSudokuStore()
    await s.newGame('easy', seededRandom(4))
    const free = s.grid.indexOf(0)
    s.select(free); await s.enter((s.solution[free]! % 9) + 1)
    expect(s.wrong.size).toBe(0)
    for (let i = 0; i < 81; i++) if (i !== free && !s.grid[i]) { s.select(i); await s.hint() }
    expect(s.full).toBe(true)
    expect([...s.wrong]).toEqual([free])
    s.selected = null; await s.hint()
    expect(s.solved).toBe(true)
  })
})
