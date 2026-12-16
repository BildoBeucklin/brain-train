import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { db } from '@/db/database'
import {
  autoTarget, canAutoFinish, cardsAt, deal, draw as drawCard, move, stepToFoundation, won, type Pile, type State,
} from '@/games/solitaire/klondike'

const KEY = 'game.solitaire'
const MAX_UNDO = 100

/**
 * Solitär zum Entspannen: ohne Zeit, ohne Punkte. Bedienung per Antippen:
 * Karte antippen = auswählen, Ziel antippen = ablegen, ausgewählte Karte nochmal antippen = passenden Platz suchen.
 */
export const useSolitaireStore = defineStore('solitaire', () => {
  const state = shallowRef<State | null>(null)
  const history = shallowRef<State[]>([])
  const selected = ref<Pile | null>(null)
  const isWon = computed(() => !!state.value && won(state.value))
  const autoFinish = computed(() => !!state.value && canAutoFinish(state.value))

  async function save(): Promise<void> {
    if (state.value) await db.settings.put({ key: KEY, value: JSON.parse(JSON.stringify(state.value)) })
  }

  async function apply(next: State | null): Promise<boolean> {
    if (!next || !state.value) return false
    history.value = [...history.value.slice(-MAX_UNDO + 1), state.value]
    state.value = next
    selected.value = null
    await save()
    return true
  }

  async function newGame(random: () => number = Math.random): Promise<void> {
    state.value = deal(random)
    history.value = []
    selected.value = null
    await save()
  }

  async function init(): Promise<void> {
    const saved = (await db.settings.get(KEY))?.value as State | undefined
    if (saved?.tableau?.length === 7 && saved.foundations?.length === 4) {
      state.value = saved; history.value = []; selected.value = null
    } else await newGame()
  }

  async function draw(): Promise<void> { await apply(state.value && drawCard(state.value)) }

  async function undo(): Promise<void> {
    const prev = history.value.at(-1)
    if (!prev) return
    history.value = history.value.slice(0, -1)
    state.value = prev
    selected.value = null
    await save()
  }

  const same = (a: Pile, b: Pile) => JSON.stringify(a) === JSON.stringify(b)

  /** Eine Karte oder einen Platz antippen. */
  async function tap(p: Pile): Promise<void> {
    const s = state.value
    if (!s) return
    const sel = selected.value
    if (sel) {
      if (same(sel, p)) { // nochmal: selbst einen Platz suchen
        const to = autoTarget(s, sel)
        if (!(to && (await apply(move(s, sel, to))))) selected.value = null
        return
      }
      if (await apply(move(s, sel, { ...p, from: undefined } as Pile))) return
    }
    selected.value = cardsAt(s, p).length ? p : null
  }

  /** Alles aufgedeckt: Karten nacheinander auf die Ablagen legen (sichtbar, mit kurzer Pause). */
  async function finishUp(delayMs = 120): Promise<void> {
    while (state.value && !won(state.value)) {
      const next = stepToFoundation(state.value)
      if (!next) break
      state.value = next
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs))
    }
    history.value = []
    await save()
  }

  const canUndo = computed(() => history.value.length > 0)
  return { state, selected, isWon, autoFinish, canUndo, init, newGame, draw, undo, tap, finishUp }
})
