import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { db } from '@/db/database'
import { useWordGuessStore } from '@/stores/wordGuess'

beforeEach(async () => { setActivePinia(createPinia()); await db.delete(); await db.open() })

describe('Worträtsel-Store', () => {
  it('nimmt nur 5 Buchstaben, speichert Versuche, nach 6 Fehlversuchen ist Schluss', async () => {
    const w = useWordGuessStore()
    await w.newGame()
    w.answer = 'BLUME'
    for (const ch of 'TASSEN') w.type(ch)
    expect(w.input).toBe('TASSE')
    await w.submit()
    setActivePinia(createPinia())
    const v = useWordGuessStore(); await v.init()
    expect(v.guesses).toEqual(['TASSE'])
    for (let i = 0; i < 5; i++) { for (const ch of 'KATZE') v.type(ch); await v.submit() }
    expect(v.over).toBe(true); expect(v.won).toBe(false)
  })
  it('gewinnt mit dem Lösungswort', async () => {
    const w = useWordGuessStore()
    await w.newGame(); w.answer = 'KÜCHE'
    for (const ch of 'KÜCHE') w.type(ch)
    await w.submit()
    expect(w.won).toBe(true)
  })
})
