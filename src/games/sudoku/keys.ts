import { onBeforeUnmount, onMounted } from 'vue'
import type { useSudokuStore } from '@/stores/sudoku'

/** Tastatur: Pfeile bewegen die Auswahl, 1–9 trägt ein, Entf/Rücktaste/0 löscht. */
export function useKeyboardInput(s: ReturnType<typeof useSudokuStore>): void {
  const onKey = (e: KeyboardEvent) => {
    if (s.solved) return
    if (/^[1-9]$/.test(e.key)) { void s.enter(Number(e.key)); return }
    if (e.key === '0' || e.key === 'Delete' || e.key === 'Backspace') { void s.enter(0); return }
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 } as Record<string, number>)[e.key]
    if (!step) return
    e.preventDefault()
    let i = s.selected ?? 0
    for (let k = 0; k < 9; k++) {
      i = (i + step + 81) % 81
      if (!s.isGiven(i)) { s.selected = i; break }
    }
  }
  onMounted(() => window.addEventListener('keydown', onKey))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
}
