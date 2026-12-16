import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { db } from '@/db/database'
import { generate, type Board, type Difficulty } from '@/games/sudoku/generator'

interface SavedGame { puzzle: Board; solution: Board; grid: Board; difficulty: Difficulty }
const KEY = 'game.sudoku'

/**
 * Sudoku zum Entspannen: ohne Zeit, ohne Punkte, ohne Bestenliste.
 * Falsche Zahlen werden erst gezeigt, wenn alle Felder voll sind (neutral, nicht rot).
 * Der Spielstand bleibt erhalten und wird beim nächsten Öffnen fortgesetzt.
 */
export const useSudokuStore = defineStore('sudoku', () => {
  const puzzle = ref<Board>([])
  const solution = ref<Board>([])
  const grid = ref<Board>([])
  const difficulty = ref<Difficulty>('easy')
  const selected = ref<number | null>(null)

  const full = computed(() => grid.value.length === 81 && !grid.value.includes(0))
  const solved = computed(() => full.value && grid.value.every((n, i) => n === solution.value[i]))
  /** Falsche Zahlen, nur wenn alles ausgefüllt ist. */
  const wrong = computed(() => new Set(full.value && !solved.value ? grid.value.flatMap((n, i) => (n !== solution.value[i] ? [i] : [])) : []))

  const isGiven = (i: number) => puzzle.value[i] !== 0

  async function save(): Promise<void> {
    const game: SavedGame = { puzzle: [...puzzle.value], solution: [...solution.value], grid: [...grid.value], difficulty: difficulty.value }
    await db.settings.put({ key: KEY, value: game })
  }

  async function newGame(d: Difficulty = difficulty.value, random: () => number = Math.random): Promise<void> {
    const g = generate(random, d)
    puzzle.value = g.puzzle; solution.value = g.solution; grid.value = [...g.puzzle]
    difficulty.value = d
    selected.value = null
    await save()
  }

  /** Gespeichertes Spiel fortsetzen, sonst ein neues beginnen. */
  async function init(): Promise<void> {
    const row = await db.settings.get(KEY)
    const g = row?.value as SavedGame | undefined
    if (g?.grid?.length === 81 && g.puzzle?.length === 81 && g.solution?.length === 81) {
      puzzle.value = g.puzzle; solution.value = g.solution; grid.value = g.grid; difficulty.value = g.difficulty
      selected.value = null
    } else {
      await newGame('easy')
    }
  }

  function select(i: number): void {
    if (!isGiven(i)) selected.value = i
  }

  /** 0 = Feld leeren. */
  async function enter(n: number): Promise<void> {
    const i = selected.value
    if (i == null || isGiven(i)) return
    grid.value = grid.value.map((v, k) => (k === i ? n : v))
    await save()
  }

  /** Tipp: richtige Zahl ins gewählte Feld (oder ein beliebiges leeres/falsches Feld). */
  async function hint(): Promise<void> {
    let i = selected.value
    if (i == null || grid.value[i] === solution.value[i]) {
      i = grid.value.findIndex((n, k) => n !== solution.value[k])
      if (i < 0) return
      selected.value = i
    }
    await enter(solution.value[i]!)
  }

  return { puzzle, solution, grid, difficulty, selected, full, solved, wrong, isGiven, init, newGame, select, enter, hint }
})
