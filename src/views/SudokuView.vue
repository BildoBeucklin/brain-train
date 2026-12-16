<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Delete, Lightbulb, PartyPopper, RotateCcw } from 'lucide-vue-next'
import BigButton from '@/components/BigButton.vue'
import DisplayControls from '@/components/DisplayControls.vue'
import WindowControls from '@/components/WindowControls.vue'
import { DIFFICULTIES } from '@/games/sudoku/generator'
import { useKeyboardInput } from '@/games/sudoku/keys'
import { useSudokuStore } from '@/stores/sudoku'

/** Sudoku: Feld antippen, dann Zahl wählen. Kein Zeitdruck, keine Punkte. */
const sudoku = useSudokuStore()
const router = useRouter()
const ready = ref(false)
const confirmNew = ref(false)

onMounted(async () => { await sudoku.init(); ready.value = true })
useKeyboardInput(sudoku)

const label = (i: number) => {
  const r = Math.floor(i / 9) + 1, c = (i % 9) + 1, n = sudoku.grid[i]
  return `Zeile ${r}, Spalte ${c}: ${n ? n : 'leer'}${sudoku.isGiven(i) ? ', vorgegeben' : ''}`
}

async function start(d = sudoku.difficulty) { confirmNew.value = false; await sudoku.newGame(d) }
</script>

<template>
  <main class="sudoku">
    <header class="head">
      <h1>Sudoku</h1>
      <div class="levels" role="radiogroup" aria-label="Schwierigkeit">
        <button
          v-for="d in DIFFICULTIES" :key="d.id" type="button" role="radio" class="lvl"
          :class="{ on: sudoku.difficulty === d.id }" :aria-checked="sudoku.difficulty === d.id"
          :data-testid="`sudoku-${d.id}`" @click="start(d.id)"
        >{{ d.label }}</button>
      </div>
      <div class="head-right"><DisplayControls /><WindowControls /></div>
    </header>

    <div v-if="ready" class="layout">
      <div class="board" role="grid" aria-label="Sudoku-Feld" data-testid="sudoku-board">
        <button
          v-for="(n, i) in sudoku.grid" :key="i" type="button" class="cell"
          :class="{
            given: sudoku.isGiven(i), sel: sudoku.selected === i, wrong: sudoku.wrong.has(i),
            same: !!n && sudoku.selected != null && sudoku.grid[sudoku.selected] === n,
            br: i % 9 === 2 || i % 9 === 5, bb: Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5,
          }"
          :aria-label="label(i)" :aria-pressed="sudoku.selected === i" :data-testid="`cell-${i}`"
          @click="sudoku.select(i)"
        >{{ n || '' }}</button>
      </div>

      <div class="side">
        <p v-if="sudoku.solved" class="msg done" role="status" data-testid="sudoku-solved">
          <PartyPopper :size="36" aria-hidden="true" /> Geschafft! Das Sudoku ist gelöst.
        </p>
        <p v-else-if="sudoku.full" class="msg" role="status">Fast! Die markierten Zahlen passen noch nicht.</p>
        <p v-else class="msg">{{ sudoku.selected == null ? 'Tippen Sie zuerst auf ein freies Feld.' : 'Welche Zahl gehört hierher?' }}</p>

        <div class="pad">
          <button
            v-for="n in 9" :key="n" type="button" class="num" :disabled="sudoku.selected == null || sudoku.solved"
            :data-testid="`num-${n}`" @click="sudoku.enter(n)"
          >{{ n }}</button>
        </div>
        <div class="row">
          <BigButton label="Löschen" :icon="Delete" :disabled="sudoku.selected == null || sudoku.solved" @press="sudoku.enter(0)" />
          <BigButton label="Tipp" :icon="Lightbulb" :disabled="sudoku.solved" data-testid="sudoku-hint" @press="sudoku.hint()" />
        </div>
      </div>
    </div>

    <div class="bottom">
      <BigButton label="Zurück" :icon="ArrowLeft" size="large" data-testid="sudoku-back" @press="router.push('/spiele')" />
      <template v-if="sudoku.solved || confirmNew">
        <BigButton v-if="confirmNew && !sudoku.solved" label="Weiterspielen" @press="confirmNew = false" />
        <BigButton label="Neues Sudoku" :icon="RotateCcw" variant="primary" size="large" data-testid="sudoku-new-confirm" @press="start()" />
      </template>
      <BigButton v-else label="Neues Sudoku" :icon="RotateCcw" size="large" data-testid="sudoku-new" @press="confirmNew = true" />
    </div>
  </main>
</template>

<style scoped>
.sudoku {
  min-height: 100%; display: grid; grid-template-rows: auto 1fr auto; gap: var(--space-3);
  padding: min(var(--space-4), var(--page-pad)) var(--page-pad); max-width: 1400px; margin-inline: auto;
}
h1 { margin: 0; font-size: var(--text-task); }
.head { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; }
.head-right { margin-left: auto; display: flex; gap: var(--space-1); flex-wrap: wrap; }
.levels { display: flex; gap: var(--space-1); flex-wrap: wrap; }
.lvl {
  min-height: 56px; padding: 0 var(--space-3); border: 3px solid var(--color-control-border); border-radius: 999px;
  background: var(--color-surface); color: var(--color-text); font: inherit; font-size: var(--text-help); cursor: pointer;
}
.lvl.on { border-color: var(--color-accent); background: var(--color-accent-soft); font-weight: 700; }
.layout { display: flex; gap: var(--space-5); align-items: center; justify-content: center; flex-wrap: wrap; }
.board {
  --cell: min(calc(var(--vh) * 8), calc(var(--vw) * 9.5), 80px);
  display: grid; grid-template-columns: repeat(9, var(--cell));
  border: 4px solid var(--color-text); border-radius: 8px; overflow: hidden; background: var(--color-text);
  gap: 1px;
}
.cell {
  width: var(--cell); height: var(--cell); padding: 0; border: 0; background: var(--color-surface);
  color: var(--color-accent-text); font: inherit; font-size: calc(var(--cell) * 0.55); font-weight: 700; cursor: pointer;
}
.cell.br { margin-right: 3px; }
.cell.bb { margin-bottom: 3px; }
.cell.given { color: var(--color-text); background: var(--color-neutral-bg); cursor: default; }
.cell.same { background: var(--color-accent-soft); }
.cell.sel { background: var(--color-focus); color: var(--color-text); }
.cell.wrong { text-decoration: underline wavy; text-decoration-thickness: 3px; text-underline-offset: 4px; }
.cell:focus-visible { outline: 4px solid var(--color-focus-ring); outline-offset: -4px; }
.side { display: flex; flex-direction: column; gap: var(--space-3); width: min(440px, 100%); }
.msg { margin: 0; min-height: 3em; font-size: var(--text-help); display: flex; align-items: center; gap: var(--space-1); }
.msg.done { padding: var(--space-2); border: 3px solid var(--color-success-border); background: var(--color-success-bg); border-radius: var(--radius); font-weight: 700; }
.pad { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-2); }
.num {
  min-height: 88px; border: 3px solid var(--color-control-border); border-radius: var(--radius);
  background: var(--color-surface); color: var(--color-text); font: inherit; font-size: var(--text-task); font-weight: 700; cursor: pointer;
}
.num:hover:not(:disabled) { background: var(--color-accent-soft); }
.num:disabled { opacity: 0.6; cursor: default; }
.num:focus-visible { box-shadow: var(--focus-shadow); outline: none; }
.row { display: flex; gap: var(--space-2); flex-wrap: wrap; }
.row > * { flex: 1; }
.bottom { display: flex; justify-content: space-between; gap: var(--space-2); flex-wrap: wrap; }
</style>
