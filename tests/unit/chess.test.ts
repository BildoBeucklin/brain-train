import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { db } from '@/db/database'
import { useChessStore } from '@/stores/chess'

beforeEach(async () => { setActivePinia(createPinia()); await db.delete(); await db.open() })

describe('Schach-Store', () => {
  it('Figur wählen, ziehen, Computer antwortet, Rückgängig nimmt beides zurück, Stand bleibt', async () => {
    const c = useChessStore()
    await c.newGame('easy')
    await c.tap('e2')
    expect(c.targets.sort()).toEqual(['e3', 'e4'])
    await c.tap('e4', 0)
    const black = c.board.flat().filter((p) => p?.color === 'b')
    expect(black).toHaveLength(16)
    expect(c.board[4]![4]?.type).toBe('p') // e4
    setActivePinia(createPinia())
    const d = useChessStore(); await d.init()
    expect(d.board[4]![4]?.type).toBe('p')
    await d.undo()
    expect(d.board[6]![4]?.type).toBe('p') // wieder auf e2
  })
})
