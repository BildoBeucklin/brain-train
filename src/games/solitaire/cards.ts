import type { Card } from './klondike'

// Kartenbilder: CC0-Kartenset von Andrew Tidey (src/assets/Cards Pack/License.txt)
const images = import.meta.glob<string>('@/assets/Cards Pack/PNG/Large/*.png', { eager: true, import: 'default' })
const byName = Object.fromEntries(Object.entries(images).map(([path, url]) => [path.split('/').pop()!.replace('.png', ''), url]))

export const cardImage = (c: Card) => byName[`${c.suit} ${c.rank}`]!
export const backImage = byName['Back Blue 1']!

const RANKS = ['', 'Ass', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Bube', 'Dame', 'König']
const SUIT_NAMES = { Hearts: 'Herz', Diamond: 'Karo', Clubs: 'Kreuz', Spades: 'Pik' } as const
export const cardName = (c: Card) => `${SUIT_NAMES[c.suit]} ${RANKS[c.rank]}`
