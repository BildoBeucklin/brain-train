import { createRouter, createWebHashHistory } from 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** Nur nach PIN-Eingabe nutzbar; AdminView zeigt sonst die PIN-Abfrage. */
    requiresPin?: boolean
  }
}

// Hash-History: funktioniert ohne Server-Rewrites, in Tauri wie als PWA.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'start', component: () => import('@/views/StartView.vue') },
    { path: '/training', name: 'training', component: () => import('@/views/TrainingView.vue') },
    { path: '/spiele', name: 'spiele', component: () => import('@/views/GamesView.vue') },
    { path: '/spiele/sudoku', name: 'sudoku', component: () => import('@/views/SudokuView.vue') },
    { path: '/spiele/solitaer', name: 'solitaer', component: () => import('@/views/SolitaireView.vue') },
    { path: '/spiele/schach', name: 'schach', component: () => import('@/views/ChessView.vue') },
    { path: '/spiele/woerter', name: 'woerter', component: () => import('@/views/WordGuessView.vue') },
    { path: '/verlauf', redirect: { name: 'verwaltung', query: { tab: 'verlauf' } } },
    { path: '/verwaltung', name: 'verwaltung', component: () => import('@/views/AdminView.vue'), meta: { requiresPin: true } },
    ...(import.meta.env.DEV
      ? [{ path: '/vorschau', name: 'vorschau', component: () => import('@/views/PreviewView.vue') }]
      : []),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Screenreader: Seitentitel setzen und die Überschrift der neuen Ansicht vorlesen lassen
router.afterEach(async (to, from) => {
  const { focusHeading, titleFor } = await import('@/composables/useHeadingFocus')
  document.title = titleFor(to.name)
  if (from.matched.length) void focusHeading()
})

// Training nur mit laufender Einheit (z. B. nicht nach einem Neuladen mitten drin)
router.beforeEach(async (to) => {
  if (to.name !== 'training') return true
  const { useTrainingStore } = await import('@/stores/training')
  return useTrainingStore().stage === 'idle' ? { name: 'start' } : true
})
