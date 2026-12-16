import { shuffle } from '@/exercises/random'

/** Klondike-Solitär (1 Karte ziehen). Reine Logik ohne Vue; Züge liefern einen neuen Zustand. */
export type Suit = 'Hearts' | 'Diamond' | 'Clubs' | 'Spades'
export const SUITS: readonly Suit[] = ['Hearts', 'Diamond', 'Clubs', 'Spades']
export interface Card { suit: Suit; rank: number; up: boolean } // rank 1 = Ass … 13 = König

export interface State {
  stock: Card[] // verdeckt; letzte = oberste
  waste: Card[]
  foundations: Card[][] // 4 Ablagen, je von Ass bis König
  tableau: Card[][] // 7 Stapel
}

/** Wo eine Karte liegt bzw. wohin sie soll. */
export type Pile = { kind: 'waste' } | { kind: 'foundation'; index: number } | { kind: 'tableau'; index: number; from?: number }

export const isRed = (c: Card) => c.suit === 'Hearts' || c.suit === 'Diamond'

export function deal(random: () => number): State {
  const deck = shuffle(random, SUITS.flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 1, up: false }))))
  const tableau: Card[][] = []
  for (let i = 0; i < 7; i++) {
    const pile = deck.splice(0, i + 1)
    pile[i]!.up = true
    tableau.push(pile)
  }
  return { stock: deck, waste: [], foundations: [[], [], [], []], tableau }
}

const clone = (s: State): State => ({
  stock: s.stock.map((c) => ({ ...c })), waste: s.waste.map((c) => ({ ...c })),
  foundations: s.foundations.map((p) => p.map((c) => ({ ...c }))), tableau: s.tableau.map((p) => p.map((c) => ({ ...c }))),
})

/** Stapel antippen: eine Karte aufdecken bzw. den Ablagestapel zurücklegen. */
export function draw(s: State): State | null {
  if (!s.stock.length && !s.waste.length) return null
  const n = clone(s)
  if (n.stock.length) { const c = n.stock.pop()!; c.up = true; n.waste.push(c) }
  else { n.stock = n.waste.reverse().map((c) => ({ ...c, up: false })); n.waste = [] }
  return n
}

/** Karten, die ab der Quelle bewegt würden. */
export function cardsAt(s: State, from: Pile): Card[] {
  if (from.kind === 'waste') return s.waste.slice(-1)
  if (from.kind === 'foundation') return s.foundations[from.index]!.slice(-1)
  const pile = s.tableau[from.index]!
  const i = from.from ?? pile.length - 1
  return pile[i]?.up ? pile.slice(i) : []
}

export function canPlace(s: State, cards: Card[], to: Pile): boolean {
  const c = cards[0]
  if (!c) return false
  if (to.kind === 'foundation') {
    const top = s.foundations[to.index]!.at(-1)
    return cards.length === 1 && (top ? top.suit === c.suit && top.rank === c.rank - 1 : c.rank === 1)
  }
  if (to.kind === 'tableau') {
    const top = s.tableau[to.index]!.at(-1)
    return top ? top.up && isRed(top) !== isRed(c) && top.rank === c.rank + 1 : c.rank === 13
  }
  return false
}

export function move(s: State, from: Pile, to: Pile): State | null {
  if (from.kind === to.kind && (from as { index?: number }).index === (to as { index?: number }).index) return null
  const cards = cardsAt(s, from)
  if (!canPlace(s, cards, to)) return null
  const n = clone(s)
  const src = from.kind === 'waste' ? n.waste : from.kind === 'foundation' ? n.foundations[from.index]! : n.tableau[from.index]!
  const moved = src.splice(src.length - cards.length)
  const last = src.at(-1)
  if (from.kind === 'tableau' && last && !last.up) last.up = true
  ;(to.kind === 'foundation' ? n.foundations[to.index]! : n.tableau[(to as { index: number }).index]!).push(...moved)
  return n
}

/** Passendes Ziel für einen Einzeltipp: zuerst Ablage, dann Spalten. */
export function autoTarget(s: State, from: Pile): Pile | null {
  const cards = cardsAt(s, from)
  if (cards.length === 1 && from.kind !== 'foundation') {
    for (let i = 0; i < 4; i++) if (canPlace(s, cards, { kind: 'foundation', index: i })) return { kind: 'foundation', index: i }
  }
  for (let i = 0; i < 7; i++) {
    if (from.kind === 'tableau' && from.index === i) continue
    // König nicht sinnlos von einer leeren Spalte in die nächste schieben
    if (from.kind === 'tableau' && (from.from ?? 0) === 0 && !s.tableau[i]!.length) continue
    if (canPlace(s, cards, { kind: 'tableau', index: i })) return { kind: 'tableau', index: i }
  }
  return null
}

export const won = (s: State) => s.foundations.every((p) => p.length === 13)

/** Alles aufgedeckt und kein Stapel mehr: das Spiel kann sich selbst zu Ende legen. */
export const canAutoFinish = (s: State) => !won(s) && !s.stock.length && !s.waste.length && s.tableau.every((p) => p.every((c) => c.up))

/** Ein Zug auf die Ablage, falls möglich (für automatisches Beenden). */
export function stepToFoundation(s: State): State | null {
  const sources: Pile[] = [{ kind: 'waste' }, ...s.tableau.map((_, index) => ({ kind: 'tableau' as const, index }))]
  for (const from of sources) {
    const cards = cardsAt(s, from)
    if (cards.length !== 1) continue
    for (let i = 0; i < 4; i++) {
      const to: Pile = { kind: 'foundation', index: i }
      if (canPlace(s, cards, to)) return move(s, from, to)
    }
  }
  return null
}
