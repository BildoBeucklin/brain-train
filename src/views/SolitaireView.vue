<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, PartyPopper, RotateCcw, Undo2, WandSparkles } from 'lucide-vue-next'
import BigButton from '@/components/BigButton.vue'
import DisplayControls from '@/components/DisplayControls.vue'
import WindowControls from '@/components/WindowControls.vue'
import { backImage, cardImage, cardName } from '@/games/solitaire/cards'
import type { Pile } from '@/games/solitaire/klondike'
import { useSolitaireStore } from '@/stores/solitaire'

/** Solitär (Klondike, 1 Karte ziehen): antippen statt ziehen. Kein Zeitdruck, keine Punkte. */
const sol = useSolitaireStore()
const router = useRouter()
const ready = ref(false)
const confirmNew = ref(false)

onMounted(async () => { await sol.init(); ready.value = true })

const isSel = (p: Pile) => JSON.stringify(sol.selected) === JSON.stringify(p)
/** Ausgewählt ist diese Karte oder eine darüber in derselben Spalte. */
const inSelection = (col: number, i: number) => {
  const s = sol.selected
  return s?.kind === 'tableau' && s.index === col && i >= (s.from ?? sol.state!.tableau[col]!.length - 1)
}
const tapTableau = (col: number, i: number) => {
  const pile = sol.state!.tableau[col]!
  void sol.tap(i === pile.length - 1 ? { kind: 'tableau', index: col } : { kind: 'tableau', index: col, from: i })
}
async function start() { confirmNew.value = false; await sol.newGame() }
</script>

<template>
  <main class="solitaire">
    <header class="head">
      <h1>Solitär</h1>
      <p class="help">Karte antippen, dann den Platz antippen. Zweimal antippen legt die Karte automatisch passend ab.</p>
      <div class="head-right"><DisplayControls /><WindowControls /></div>
    </header>

    <div v-if="ready && sol.state" class="table" data-testid="solitaire-table">
      <div class="top">
        <button type="button" class="slot" data-testid="stock" :aria-label="sol.state.stock.length ? `Stapel, ${sol.state.stock.length} Karten: Karte aufdecken` : 'Stapel leer: Karten zurücklegen'" @click="sol.draw()">
          <img v-if="sol.state.stock.length" :src="backImage" alt="" class="card" />
          <RotateCcw v-else-if="sol.state.waste.length" :size="40" aria-hidden="true" />
        </button>
        <button
          type="button" class="slot" :class="{ sel: isSel({ kind: 'waste' }) }" data-testid="waste"
          :aria-label="sol.state.waste.length ? `Aufgedeckt: ${cardName(sol.state.waste.at(-1)!)}` : 'Aufgedeckt: leer'"
          @click="sol.tap({ kind: 'waste' })"
        >
          <img v-if="sol.state.waste.length" :src="cardImage(sol.state.waste.at(-1)!)" alt="" class="card" />
        </button>
        <span class="spacer" />
        <button
          v-for="(f, fi) in sol.state.foundations" :key="fi" type="button" class="slot found"
          :class="{ sel: isSel({ kind: 'foundation', index: fi }) }" :data-testid="`foundation-${fi}`"
          :aria-label="f.length ? `Ablage ${fi + 1}: ${cardName(f.at(-1)!)}` : `Ablage ${fi + 1}: leer, hier beginnt ein Ass`"
          @click="sol.tap({ kind: 'foundation', index: fi })"
        >
          <img v-if="f.length" :src="cardImage(f.at(-1)!)" alt="" class="card" />
          <span v-else class="ace" aria-hidden="true">A</span>
        </button>
      </div>

      <div class="cols">
        <div v-for="(pile, col) in sol.state.tableau" :key="col" class="col">
          <button
            v-if="!pile.length" type="button" class="slot" :data-testid="`col-${col}`"
            :aria-label="`Spalte ${col + 1}: leer, hier passt ein König`" @click="sol.tap({ kind: 'tableau', index: col })"
          />
          <button
            v-for="(c, i) in pile" :key="`${c.suit}${c.rank}`" type="button" class="stacked"
            :class="{ down: !c.up, sel: inSelection(col, i), last: i === pile.length - 1 }"
            :disabled="!c.up" :data-testid="`col-${col}-${i}`"
            :aria-label="c.up ? `Spalte ${col + 1}: ${cardName(c)}` : 'verdeckte Karte'"
            @click="tapTableau(col, i)"
          >
            <img :src="c.up ? cardImage(c) : backImage" alt="" class="card" />
          </button>
        </div>
      </div>

      <p v-if="sol.isWon" class="msg done" role="status" data-testid="solitaire-won">
        <PartyPopper :size="36" aria-hidden="true" /> Geschafft! Alle Karten liegen auf den Ablagen.
      </p>
    </div>

    <div class="bottom">
      <BigButton label="Zurück" :icon="ArrowLeft" size="large" @press="router.push('/spiele')" />
      <div class="actions">
        <BigButton v-if="sol.autoFinish" label="Fertig legen" :icon="WandSparkles" variant="primary" data-testid="auto-finish" @press="sol.finishUp()" />
        <BigButton label="Rückgängig" :icon="Undo2" :disabled="!sol.canUndo || sol.isWon" data-testid="undo" @press="sol.undo()" />
        <template v-if="sol.isWon || confirmNew">
          <BigButton v-if="confirmNew && !sol.isWon" label="Weiterspielen" @press="confirmNew = false" />
          <BigButton label="Neues Spiel" :icon="RotateCcw" variant="primary" data-testid="solitaire-new-confirm" @press="start" />
        </template>
        <BigButton v-else label="Neues Spiel" :icon="RotateCcw" data-testid="solitaire-new" @press="confirmNew = true" />
      </div>
    </div>
  </main>
</template>

<style scoped>
.solitaire {
  min-height: 100%; display: grid; grid-template-rows: auto 1fr auto; gap: var(--space-2);
  padding: min(var(--space-3), var(--page-pad)) var(--page-pad); max-width: 1400px; margin-inline: auto;
}
h1 { margin: 0; font-size: var(--text-task); }
.head { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; }
.help { margin: 0; flex: 1; min-width: 280px; font-size: var(--text-min); color: var(--color-text-muted); }
.head-right { display: flex; gap: var(--space-1); flex-wrap: wrap; }
.table {
  --w: min(calc(var(--vw) * 11.5), calc(var(--vh) * 15), 160px);
  --h: calc(var(--w) * 138 / 103);
  --gap: min(var(--space-2), calc(var(--vw) * 1.5));
  display: flex; flex-direction: column; gap: var(--space-3); align-items: center;
}
.top, .cols { display: grid; grid-template-columns: repeat(7, var(--w)); gap: var(--gap); }
.spacer { display: block; }
.slot, .stacked { padding: 0; border: 0; background: none; cursor: pointer; font: inherit; color: inherit; }
.slot {
  width: var(--w); height: var(--h); border: 3px dashed var(--color-control-border); border-radius: 10px;
  display: grid; place-items: center; color: var(--color-text-muted);
}
.slot:has(img) { border-color: transparent; }
.ace { font-size: calc(var(--w) * 0.4); font-weight: 700; opacity: 0.5; }
.card { display: block; width: var(--w); height: var(--h); border-radius: 8px; image-rendering: auto; }
.col { display: flex; flex-direction: column; }
.stacked { height: calc(var(--h) * 0.3); overflow: visible; border-radius: 8px; position: relative; }
.stacked.down { height: calc(var(--h) * 0.14); cursor: default; }
.stacked.last { height: var(--h); }
.stacked:disabled { opacity: 1; }
.sel .card, .slot.sel .card { outline: 5px solid var(--color-focus); outline-offset: -2px; box-shadow: 0 0 0 7px var(--color-focus-ring); }
.slot:focus-visible, .stacked:focus-visible { outline: none; }
.slot:focus-visible, .stacked:focus-visible .card { box-shadow: var(--focus-shadow); }
.msg { margin: 0; font-size: var(--text-help); display: flex; align-items: center; gap: var(--space-1); }
.msg.done { padding: var(--space-2); border: 3px solid var(--color-success-border); background: var(--color-success-bg); border-radius: var(--radius); font-weight: 700; }
.bottom { display: flex; justify-content: space-between; gap: var(--space-2); flex-wrap: wrap; }
.actions { display: flex; gap: var(--space-2); flex-wrap: wrap; justify-content: flex-end; }
</style>
