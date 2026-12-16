<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowLeft, ChessKnight, Grid3x3, Spade, Type } from 'lucide-vue-next'
import BigButton from '@/components/BigButton.vue'
import DisplayControls from '@/components/DisplayControls.vue'
import WindowControls from '@/components/WindowControls.vue'

/** Spiele zum Entspannen – ohne Niveau, ohne Zeit, ohne Punkte. */
const router = useRouter()
const games = [
  { id: 'sudoku', label: 'Sudoku', text: 'Zahlen von 1 bis 9 eintragen', icon: Grid3x3, route: '/spiele/sudoku' },
  { id: 'solitaer', label: 'Solitär', text: 'Karten der Reihe nach ablegen', icon: Spade, route: '/spiele/solitaer' },
  { id: 'schach', label: 'Schach', text: 'Gegen den Computer spielen', icon: ChessKnight, route: '/spiele/schach' },
  { id: 'woerter', label: 'Worträtsel', text: 'Ein Wort mit 5 Buchstaben finden', icon: Type, route: '/spiele/woerter' },
]
</script>

<template>
  <main class="games">
    <header class="head">
      <h1>Welches Spiel möchten Sie spielen?</h1>
      <div class="head-right"><DisplayControls /><WindowControls /></div>
    </header>

    <div class="list">
      <button
        v-for="g in games" :key="g.id" type="button" class="game" :disabled="!g.route"
        :data-testid="`game-${g.id}`" @click="g.route && router.push(g.route)"
      >
        <component :is="g.icon" :size="56" aria-hidden="true" />
        <span class="txt"><strong>{{ g.label }}</strong><span>{{ g.text }}</span></span>
      </button>
    </div>

    <div class="bottom">
      <BigButton label="Zurück" :icon="ArrowLeft" size="large" data-testid="games-back" @press="router.push('/')" />
    </div>
  </main>
</template>

<style scoped>
.games {
  min-height: 100%; display: grid; grid-template-rows: auto 1fr auto; gap: var(--space-5);
  padding: min(var(--space-6), var(--page-pad)) var(--page-pad); max-width: 1400px; margin-inline: auto;
}
h1 { margin: 0; font-size: var(--text-task); }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; }
.head-right { display: flex; gap: var(--space-1); flex-wrap: wrap; justify-content: flex-end; }
.list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(380px, 100%), 1fr)); gap: var(--space-3); align-content: center; }
.game {
  display: flex; align-items: center; gap: var(--space-3); min-height: 160px; padding: var(--space-3);
  border: 3px solid var(--color-control-border); border-radius: var(--radius); background: var(--color-surface);
  color: var(--color-text); text-align: left; cursor: pointer; font: inherit;
}
.game:hover:not(:disabled) { background: var(--color-accent-soft); border-color: var(--color-accent); }
.game:disabled { opacity: 0.6; cursor: default; }
.game:focus-visible { box-shadow: var(--focus-shadow); outline: none; }
.game :deep(svg) { color: var(--color-accent-text); flex: none; }
.txt { display: flex; flex-direction: column; gap: var(--space-1); }
.txt strong { font-size: var(--text-answer); }
.txt span { font-size: var(--text-help); color: var(--color-text-muted); }
.bottom { display: flex; justify-content: flex-end; }
</style>
