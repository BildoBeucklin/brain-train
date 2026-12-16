import { Chess, type Move } from 'chess.js'

/** Einfacher Computergegner (Minimax mit Alpha-Beta auf Material + etwas Stellung). */
export type ChessLevel = 'easy' | 'medium' | 'hard'
export const CHESS_LEVELS: readonly { id: ChessLevel; label: string; depth: number; noise: number }[] = [
  { id: 'easy', label: 'Leicht', depth: 1, noise: 250 },
  { id: 'medium', label: 'Mittel', depth: 2, noise: 30 },
  { id: 'hard', label: 'Schwer', depth: 3, noise: 0 },
]

const VALUE: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }

/** Bewertung aus Sicht der Seite am Zug. */
function evaluate(g: Chess): number {
  if (g.isCheckmate()) return -100_000
  if (g.isDraw()) return 0
  let score = 0
  const board = g.board()
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = board[r]![f]
    if (!p) continue
    const center = 3.5 - Math.max(Math.abs(3.5 - r), Math.abs(3.5 - f)) // 0 Rand … 3 Mitte
    const v = VALUE[p.type]! + (p.type === 'n' || p.type === 'p' ? center * 8 : center * 2)
    score += p.color === g.turn() ? v : -v
  }
  return score
}

function search(g: Chess, depth: number, alpha: number, beta: number): number {
  if (depth === 0 || g.isGameOver()) return evaluate(g)
  // Schlagzüge zuerst: schnelleres Abschneiden
  const moves = g.moves({ verbose: true }).sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0))
  for (const m of moves) {
    g.move(m)
    const v = -search(g, depth - 1, -beta, -alpha)
    g.undo()
    if (v >= beta) return beta
    if (v > alpha) alpha = v
  }
  return alpha
}

export function bestMove(fen: string, level: ChessLevel, random: () => number = Math.random): Move | null {
  const g = new Chess(fen)
  const { depth, noise } = CHESS_LEVELS.find((l) => l.id === level)!
  let best: Move | null = null
  let bestScore = -Infinity
  for (const m of g.moves({ verbose: true })) {
    g.move(m)
    const v = -search(g, depth - 1, -Infinity, Infinity) + random() * noise
    g.undo()
    if (v > bestScore) { bestScore = v; best = m }
  }
  return best
}
