import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { db } from '@/db/database'
import { seededRandom } from '@/exercises/random'
import { useSolitaireStore } from '@/stores/solitaire'

beforeEach(async () => { setActivePinia(createPinia()); await db.delete(); await db.open() })

describe('Solitär-Store', () => {
  it('ziehen, rückgängig, Spielstand bleibt erhalten', async () => {
    const s = useSolitaireStore()
    await s.newGame(seededRandom(5))
    await s.draw()
    expect(s.state!.waste).toHaveLength(1)
    await s.draw()
    await s.undo()
    expect(s.state!.waste).toHaveLength(1)
    setActivePinia(createPinia())
    const t = useSolitaireStore(); await t.init()
    expect(t.state!.waste).toHaveLength(1)
  })

  it('Antippen wählt aus; nochmal Antippen sucht einen Platz oder hebt die Auswahl auf', async () => {
    const s = useSolitaireStore()
    await s.newGame(seededRandom(9))
    await s.tap({ kind: 'tableau', index: 0 })
    expect(s.selected).toEqual({ kind: 'tableau', index: 0 })
    const before = s.state
    await s.tap({ kind: 'tableau', index: 0 })
    expect(s.selected).toBeNull()
    if (s.state !== before) expect(s.canUndo).toBe(true)
  })
})
