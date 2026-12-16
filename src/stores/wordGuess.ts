import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { db } from '@/db/database'
import { pick } from '@/exercises/random'
import { letterStates, score } from '@/games/words/logic'
import { LETTERS, ROWS, WORDS } from '@/games/words/words'

const KEY = 'game.words'

/**
 * Worträtsel: ein Wort mit 5 Buchstaben in 6 Versuchen finden. Jede Eingabe mit 5 Buchstaben zählt
 * (kein Wörterbuch-Zwang, damit niemand an der Rechtschreibung hängen bleibt). Ohne Zeit, ohne Punkte.
 */
export const useWordGuessStore = defineStore('wordGuess', () => {
  const answer = ref('')
  const guesses = ref<string[]>([])
  const input = ref('')

  const won = computed(() => guesses.value.includes(answer.value))
  const over = computed(() => won.value || guesses.value.length >= ROWS)
  const marks = computed(() => guesses.value.map((g) => score(g, answer.value)))
  const keys = computed(() => letterStates(guesses.value, answer.value))

  async function save(): Promise<void> {
    await db.settings.put({ key: KEY, value: { answer: answer.value, guesses: [...guesses.value] } })
  }

  async function newGame(random: () => number = Math.random): Promise<void> {
    let next = pick(random, WORDS)
    if (next === answer.value) next = pick(random, WORDS)
    answer.value = next; guesses.value = []; input.value = ''
    await save()
  }

  async function init(): Promise<void> {
    const s = (await db.settings.get(KEY))?.value as { answer?: string; guesses?: string[] } | undefined
    if (s?.answer && [...s.answer].length === LETTERS) {
      answer.value = s.answer; guesses.value = s.guesses ?? []; input.value = ''
    } else await newGame()
  }

  function type(ch: string): void {
    if (!over.value && [...input.value].length < LETTERS && /^[A-ZÄÖÜ]$/.test(ch)) input.value += ch
  }
  function back(): void { input.value = [...input.value].slice(0, -1).join('') }

  async function submit(): Promise<void> {
    if (over.value || [...input.value].length !== LETTERS) return
    guesses.value = [...guesses.value, input.value]
    input.value = ''
    await save()
  }

  return { answer, guesses, input, won, over, marks, keys, init, newGame, type, back, submit }
})
