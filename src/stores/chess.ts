import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { Chess, type Square } from 'chess.js'
import { db } from '@/db/database'
import { bestMove, type ChessLevel } from '@/games/chess/ai'

const KEY = 'game.chess'

/**
 * Schach gegen den Computer. Man spielt Weiß; Feld antippen = Figur wählen, Zielfeld antippen = ziehen.
 * Bauern werden automatisch zur Dame. Ohne Zeit, ohne Wertung; Rückgängig jederzeit.
 */
export const useChessStore = defineStore('chess', () => {
  const game = shallowRef(new Chess())
  const version = ref(0) // chess.js ist nicht reaktiv
  const level = ref<ChessLevel>('easy')
  const selected = ref<Square | null>(null)
  const thinking = ref(false)
  const lastMove = ref<{ from: Square; to: Square } | null>(null)

  const touch = () => { version.value++ }
  const board = computed(() => (version.value, game.value.board()))
  const targets = computed(() => {
    void version.value
    return selected.value ? game.value.moves({ square: selected.value, verbose: true }).map((m) => m.to) : []
  })
  const status = computed<'play' | 'won' | 'lost' | 'draw'>(() => {
    void version.value
    const g = game.value
    if (g.isCheckmate()) return g.turn() === 'w' ? 'lost' : 'won'
    if (g.isDraw() || g.isStalemate()) return 'draw'
    return 'play'
  })
  const inCheck = computed(() => (version.value, game.value.inCheck()))
  const canUndo = computed(() => (version.value, game.value.history().length > 0) && !thinking.value)

  async function save(): Promise<void> {
    await db.settings.put({ key: KEY, value: { pgn: game.value.pgn(), level: level.value } })
  }

  async function newGame(l: ChessLevel = level.value): Promise<void> {
    game.value = new Chess(); level.value = l; selected.value = null; lastMove.value = null; touch()
    await save()
  }

  async function init(): Promise<void> {
    const saved = (await db.settings.get(KEY))?.value as { pgn?: string; level?: ChessLevel } | undefined
    const g = new Chess()
    try { if (saved?.pgn) g.loadPgn(saved.pgn) } catch { /* beschädigt: neu beginnen */ }
    game.value = g; level.value = saved?.level ?? 'easy'; selected.value = null; lastMove.value = null; touch()
    if (g.turn() === 'b' && !g.isGameOver()) await computerMove()
  }

  async function computerMove(delayMs = 400): Promise<void> {
    thinking.value = true
    await new Promise((r) => setTimeout(r, delayMs)) // Zeit zum Hinsehen, und die Oberfläche bleibt bedienbar
    const m = bestMove(game.value.fen(), level.value)
    if (m) { game.value.move(m); lastMove.value = { from: m.from, to: m.to } }
    thinking.value = false
    touch()
    await save()
  }

  async function tap(sq: Square, delayMs?: number): Promise<void> {
    const g = game.value
    if (thinking.value || status.value !== 'play' || g.turn() !== 'w') return
    if (selected.value && targets.value.includes(sq)) {
      g.move({ from: selected.value, to: sq, promotion: 'q' })
      lastMove.value = { from: selected.value, to: sq }
      selected.value = null
      touch()
      await save()
      if (status.value === 'play') await computerMove(delayMs)
      return
    }
    const p = g.get(sq)
    selected.value = p?.color === 'w' && selected.value !== sq ? sq : null
  }

  /** Eigenen Zug samt Antwort des Computers zurücknehmen. */
  async function undo(): Promise<void> {
    if (!canUndo.value) return
    game.value.undo()
    if (game.value.turn() === 'b') game.value.undo()
    selected.value = null; lastMove.value = null; touch()
    await save()
  }

  return { board, level, selected, targets, thinking, status, inCheck, canUndo, lastMove, init, newGame, tap, undo }
})
