<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Check, CornerDownLeft, Delete, Dot, Minus, PartyPopper, RotateCcw } from 'lucide-vue-next'
import BigButton from '@/components/BigButton.vue'
import DisplayControls from '@/components/DisplayControls.vue'
import WindowControls from '@/components/WindowControls.vue'
import type { Mark } from '@/games/words/logic'
import { LETTERS, ROWS } from '@/games/words/words'
import { useWordGuessStore } from '@/stores/wordGuess'

/** Worträtsel. Markierungen immer mit Farbe UND Symbol (Haken, Punkt, Strich) – auch ohne Farbsehen lesbar. */
const w = useWordGuessStore()
const router = useRouter()
const ready = ref(false)
const confirmNew = ref(false)

const KEYBOARD = ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM']
const MARK_ICON = { hit: Check, near: Dot, miss: Minus }
const MARK_TEXT = { hit: 'richtig', near: 'kommt vor, andere Stelle', miss: 'kommt nicht vor' }

const rows = computed(() => Array.from({ length: ROWS }, (_, r) => {
  const word = r < w.guesses.length ? w.guesses[r]! : r === w.guesses.length ? w.input : ''
  const letters = [...word]
  return Array.from({ length: LETTERS }, (_, i) => ({ ch: letters[i] ?? '', mark: (w.marks[r]?.[i] ?? null) as Mark | null }))
}))

function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Enter') void w.submit()
  else if (e.key === 'Backspace') w.back()
  else if (e.key.length === 1) w.type(e.key.toUpperCase())
}
onMounted(async () => { await w.init(); ready.value = true; window.addEventListener('keydown', onKey) })
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

async function start() { confirmNew.value = false; await w.newGame() }
</script>

<template>
  <main class="words">
    <header class="head">
      <h1>Worträtsel</h1>
      <p class="help">Finden Sie das Wort mit 5 Buchstaben. Sie haben 6 Versuche.</p>
      <div class="head-right"><DisplayControls /><WindowControls /></div>
    </header>

    <div v-if="ready" class="layout">
      <div class="grid" data-testid="word-grid">
        <div v-for="(row, r) in rows" :key="r" class="row" :aria-label="`Versuch ${r + 1}`" role="group">
          <span
            v-for="(t, i) in row" :key="i" class="tile" :class="[t.mark, { filled: t.ch }]"
            :aria-label="t.ch ? `${t.ch}${t.mark ? `, ${MARK_TEXT[t.mark]}` : ''}` : 'leer'"
          >
            <span class="ch">{{ t.ch }}</span>
            <component :is="MARK_ICON[t.mark]" v-if="t.mark" class="mk" :size="20" :stroke-width="3" aria-hidden="true" />
          </span>
        </div>
      </div>

      <div class="side">
        <ul class="legend" aria-label="Erklärung">
          <li><span class="tile sm hit"><Check :size="18" :stroke-width="3" /></span> richtige Stelle</li>
          <li><span class="tile sm near"><Dot :size="18" :stroke-width="3" /></span> kommt vor, aber an anderer Stelle</li>
          <li><span class="tile sm miss"><Minus :size="18" :stroke-width="3" /></span> kommt nicht vor</li>
        </ul>
        <p v-if="w.won" class="msg done" role="status" data-testid="words-won"><PartyPopper :size="32" aria-hidden="true" /> Gefunden! Das Wort war {{ w.answer }}.</p>
        <p v-else-if="w.over" class="msg" role="status" data-testid="words-over">Das Wort war <strong>{{ w.answer }}</strong>. Beim nächsten Mal klappt es bestimmt!</p>
      </div>

      <div v-if="!w.over" class="kb" aria-label="Tastatur">
        <div v-for="(line, li) in KEYBOARD" :key="li" class="kb-row">
          <BigButton v-if="li === 2" class="wide" label="Löschen" :icon="Delete" @press="w.back()" />
          <button
            v-for="ch in line" :key="ch" type="button" class="key" :class="w.keys.get(ch)"
            :data-testid="`key-${ch}`" @click="w.type(ch)"
          >{{ ch }}</button>
          <BigButton
            v-if="li === 2" class="wide" label="Prüfen" :icon="CornerDownLeft" variant="primary"
            :disabled="[...w.input].length !== LETTERS" data-testid="key-enter" @press="w.submit()"
          />
        </div>
      </div>
    </div>

    <div class="bottom">
      <BigButton label="Zurück" :icon="ArrowLeft" size="large" @press="router.push('/spiele')" />
      <div class="actions">
        <template v-if="w.over || confirmNew">
          <BigButton v-if="confirmNew && !w.over" label="Weiterspielen" @press="confirmNew = false" />
          <BigButton label="Neues Wort" :icon="RotateCcw" variant="primary" size="large" data-testid="words-new" @press="start" />
        </template>
        <BigButton v-else label="Neues Wort" :icon="RotateCcw" size="large" @press="confirmNew = true" />
      </div>
    </div>
  </main>
</template>

<style scoped>
.words {
  min-height: 100%; display: grid; grid-template-rows: auto 1fr auto; gap: var(--space-2);
  padding: min(var(--space-3), var(--page-pad)) var(--page-pad); max-width: 1400px; margin-inline: auto;
}
h1 { margin: 0; font-size: var(--text-task); }
.head { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; }
.help { margin: 0; flex: 1; min-width: 260px; font-size: var(--text-help); color: var(--color-text-muted); }
.head-right { display: flex; gap: var(--space-1); flex-wrap: wrap; }
.layout {
  display: grid; grid-template-columns: auto minmax(260px, 420px); grid-template-areas: 'grid side' 'kb kb';
  gap: var(--space-3) var(--space-5); justify-content: center; align-content: center;
}
@media (max-width: 900px) { .layout { grid-template-columns: auto; grid-template-areas: 'grid' 'side' 'kb'; } }
.grid { grid-area: grid; --t: min(calc(var(--vh) * 6.4), calc(var(--vw) * 13), 76px); display: grid; gap: 8px; justify-content: center; }
.row { display: flex; gap: 8px; }
.tile {
  width: var(--t); height: var(--t); border: 3px solid var(--color-line); border-radius: 12px; background: var(--color-surface);
  display: grid; place-items: center; position: relative; font-size: calc(var(--t) * 0.5); font-weight: 700; color: var(--color-text);
}
.tile.filled { border-color: var(--color-control-border); }
/* Kein Rot: richtig = Erfolgsgrün, vorhanden = Akzent hell mit kräftigem Rand, fehlt = neutral grau */
.tile.hit { background: var(--color-success-bg); border-color: var(--color-success-border); border-width: 4px; }
.tile.near { background: var(--color-accent-soft); border-color: var(--color-accent); border-style: dashed; border-width: 4px; }
.tile.miss { background: var(--color-neutral-bg); color: var(--color-neutral-text); border-color: var(--color-line); }
.mk { position: absolute; right: 2px; bottom: 2px; }
.hit .mk { color: var(--color-success-border); }
.near .mk { color: var(--color-accent-text); }
.side { grid-area: side; display: flex; flex-direction: column; gap: var(--space-3); justify-content: center; }
.legend { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--space-1); font-size: var(--text-min); }
.legend li { display: flex; align-items: center; gap: var(--space-1); }
.tile.sm { --t: 40px; width: 40px; height: 40px; flex: none; }
.msg { margin: 0; font-size: var(--text-help); display: flex; align-items: center; gap: var(--space-1); flex-wrap: wrap; }
.msg.done { padding: var(--space-2); border: 3px solid var(--color-success-border); background: var(--color-success-bg); border-radius: var(--radius); font-weight: 700; }
.kb { grid-area: kb; display: flex; flex-direction: column; gap: 8px; align-items: center; }
.kb-row { display: flex; gap: 6px; justify-content: center; flex-wrap: nowrap; max-width: 100%; }
.key {
  min-width: min(64px, calc(var(--vw) * 7.6)); height: min(64px, calc(var(--vh) * 7)); padding: 0; border: 3px solid var(--color-control-border); border-radius: 12px;
  background: var(--color-surface); color: var(--color-text); font: inherit; font-size: var(--text-answer); font-weight: 700; cursor: pointer;
}
.key:hover { background: var(--color-accent-soft); }
.key:focus-visible { box-shadow: var(--focus-shadow); outline: none; }
.key.hit { background: var(--color-success-bg); border-color: var(--color-success-border); }
.key.near { background: var(--color-accent-soft); border-color: var(--color-accent); border-style: dashed; }
.key.miss { background: var(--color-neutral-bg); color: var(--color-neutral-text); border-color: var(--color-line); }
.wide { min-height: min(64px, calc(var(--vh) * 7)) !important; min-width: 0 !important; padding: 0 var(--space-2) !important; }
.bottom { display: flex; justify-content: space-between; gap: var(--space-2); flex-wrap: wrap; }
.actions { display: flex; gap: var(--space-2); flex-wrap: wrap; }
</style>
