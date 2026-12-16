<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ChessBishop, ChessKing, ChessKnight, ChessPawn, ChessQueen, ChessRook, Handshake, PartyPopper, RotateCcw, Undo2 } from 'lucide-vue-next'
import type { Square } from 'chess.js'
import BigButton from '@/components/BigButton.vue'
import DisplayControls from '@/components/DisplayControls.vue'
import WindowControls from '@/components/WindowControls.vue'
import { CHESS_LEVELS } from '@/games/chess/ai'
import { useChessStore } from '@/stores/chess'

/** Schach gegen den Computer; Figuren: Lucide-Icons (ISC-Lizenz), Regeln: chess.js (BSD-2-Clause). */
const chess = useChessStore()
const router = useRouter()
const ready = ref(false)
const confirmNew = ref(false)
onMounted(async () => { await chess.init(); ready.value = true })

const ICONS = { p: ChessPawn, n: ChessKnight, b: ChessBishop, r: ChessRook, q: ChessQueen, k: ChessKing }
const NAMES = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' }
const FILES = 'abcdefgh'

const squares = computed(() => chess.board.flatMap((row, r) => row.map((p, f) => {
  const sq = `${FILES[f]}${8 - r}` as Square
  return { sq, p, dark: (r + f) % 2 === 1 }
})))

const message = computed(() => {
  if (chess.status === 'won') return 'Schachmatt – Sie haben gewonnen!'
  if (chess.status === 'lost') return 'Schachmatt – diesmal hat der Computer gewonnen.'
  if (chess.status === 'draw') return 'Unentschieden.'
  if (chess.thinking) return 'Der Computer überlegt …'
  if (chess.inCheck) return 'Ihr König steht im Schach.'
  return chess.selected ? 'Wohin soll die Figur? Mögliche Felder sind markiert.' : 'Sie spielen Weiß. Tippen Sie eine Figur an.'
})

async function start(l = chess.level) { confirmNew.value = false; await chess.newGame(l) }
</script>

<template>
  <main class="chess">
    <header class="head">
      <h1>Schach</h1>
      <div class="levels" role="radiogroup" aria-label="Spielstärke des Computers">
        <button
          v-for="l in CHESS_LEVELS" :key="l.id" type="button" role="radio" class="lvl"
          :class="{ on: chess.level === l.id }" :aria-checked="chess.level === l.id" @click="start(l.id)"
        >{{ l.label }}</button>
      </div>
      <div class="head-right"><DisplayControls /><WindowControls /></div>
    </header>

    <div v-if="ready" class="layout">
      <div class="board" role="grid" aria-label="Schachbrett" data-testid="chess-board">
        <button
          v-for="s in squares" :key="s.sq" type="button" class="sq"
          :class="{
            dark: s.dark, sel: chess.selected === s.sq, target: chess.targets.includes(s.sq),
            last: chess.lastMove && (chess.lastMove.from === s.sq || chess.lastMove.to === s.sq),
          }"
          :aria-label="`${s.sq}: ${s.p ? `${s.p.color === 'w' ? 'weißer' : 'schwarzer'} ${NAMES[s.p.type]}` : 'leer'}`"
          :data-testid="`sq-${s.sq}`" @click="chess.tap(s.sq)"
        >
          <component
            :is="ICONS[s.p.type]" v-if="s.p" class="piece" :class="s.p.color" :stroke-width="1.75" aria-hidden="true"
          />
          <span v-else-if="chess.targets.includes(s.sq)" class="dot" aria-hidden="true" />
        </button>
      </div>

      <div class="side">
        <p class="msg" :class="{ done: chess.status === 'won' }" role="status" data-testid="chess-status">
          <PartyPopper v-if="chess.status === 'won'" :size="32" aria-hidden="true" />
          <Handshake v-else-if="chess.status === 'draw'" :size="32" aria-hidden="true" />
          {{ message }}
        </p>
        <BigButton label="Zug zurücknehmen" :icon="Undo2" :disabled="!chess.canUndo" data-testid="chess-undo" @press="chess.undo()" />
      </div>
    </div>

    <div class="bottom">
      <BigButton label="Zurück" :icon="ArrowLeft" size="large" @press="router.push('/spiele')" />
      <div class="actions">
        <template v-if="chess.status !== 'play' || confirmNew">
          <BigButton v-if="confirmNew && chess.status === 'play'" label="Weiterspielen" @press="confirmNew = false" />
          <BigButton label="Neues Spiel" :icon="RotateCcw" variant="primary" size="large" @press="start()" />
        </template>
        <BigButton v-else label="Neues Spiel" :icon="RotateCcw" size="large" @press="confirmNew = true" />
      </div>
    </div>
  </main>
</template>

<style scoped>
.chess {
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
  --sq: min(calc(var(--vh) * 8.5), calc(var(--vw) * 10.5), 88px);
  display: grid; grid-template-columns: repeat(8, var(--sq)); border: 4px solid var(--color-text); border-radius: 6px; overflow: hidden;
}
/* Brettfarben bewusst fest (Holzoptik), in allen Designs gleich gut unterscheidbar */
.sq {
  width: var(--sq); height: var(--sq); padding: 0; border: 0; display: grid; place-items: center; cursor: pointer;
  background: #efe3c8; position: relative;
}
.sq.dark { background: #a7835a; }
.sq.last { box-shadow: inset 0 0 0 4px var(--color-accent); }
.sq.sel { box-shadow: inset 0 0 0 6px var(--color-focus); }
.sq.target .piece { filter: drop-shadow(0 0 4px var(--color-focus)); }
.sq.target { box-shadow: inset 0 0 0 4px var(--color-focus); }
.sq:focus-visible { outline: 4px solid #18231f; outline-offset: -4px; }
.piece { width: 78%; height: 78%; }
.piece.w { color: #18231f; fill: #ffffff; }
.piece.b { color: #ffffff; fill: #18231f; stroke: #18231f; }
.piece.b :deep(path) { stroke: #000; }
.dot { width: 30%; height: 30%; border-radius: 50%; background: rgb(24 35 31 / 0.45); }
.side { display: flex; flex-direction: column; gap: var(--space-3); width: min(400px, 100%); }
.msg { margin: 0; min-height: 3em; font-size: var(--text-help); display: flex; align-items: center; gap: var(--space-1); }
.msg.done { padding: var(--space-2); border: 3px solid var(--color-success-border); background: var(--color-success-bg); border-radius: var(--radius); font-weight: 700; }
.bottom { display: flex; justify-content: space-between; gap: var(--space-2); flex-wrap: wrap; }
.actions { display: flex; gap: var(--space-2); flex-wrap: wrap; }
</style>
