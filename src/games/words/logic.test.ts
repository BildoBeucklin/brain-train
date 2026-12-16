import { describe, expect, it } from 'vitest'
import { letterStates, score } from './logic'
import { WORDS } from './words'

describe('Worträtsel', () => {
  it('markiert richtige Stelle, vorhanden und fehlend', () => {
    expect(score('BLUME', 'BIRNE')).toEqual(['hit', 'miss', 'miss', 'miss', 'hit'])
    expect(score('SONNE', 'NEBEL')).toEqual(['miss', 'miss', 'near', 'miss', 'near'])
  })
  it('doppelte Buchstaben nur so oft wie im Lösungswort', () => {
    expect(score('KANNE', 'NADEL')).toEqual(['miss', 'hit', 'near', 'miss', 'near'])
  })
  it('Umlaute zählen als ein Buchstabe', () => {
    expect(score('KÜCHE', 'KÜCHE').every((m) => m === 'hit')).toBe(true)
    expect(letterStates(['MÖHRE'], 'MÖWEN').get('Ö')).toBe('hit')
  })
  it('Wortliste: genug Wörter, alle 5 Buchstaben, keine Doppelten', () => {
    expect(WORDS.length).toBeGreaterThan(100)
    expect(WORDS.every((w) => [...w].length === 5 && /^[A-ZÄÖÜ]+$/.test(w))).toBe(true)
    expect(new Set(WORDS).size).toBe(WORDS.length)
  })
})
