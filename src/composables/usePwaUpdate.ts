import { ref, watch, type Ref } from 'vue'
import type { Router } from 'vue-router'
import { isTauri } from '@/lib/files'

/**
 * Service Worker nur in der Browser-Variante (Web/PWA). Die Store-Versionen (Windows, Android,
 * Apple) laufen über Tauri und werden ausschließlich vom jeweiligen Store aktualisiert.
 *
 * Ablauf: Der Service Worker sucht regelmäßig nach einer neuen Version. Liegt eine vor, wird
 * sie automatisch aktiviert (Seite neu geladen), sobald die App auf dem Startbildschirm ist –
 * also nie mitten in einer Einheit oder einem Spiel. Zusätzlich bleibt der Knopf in den
 * Einstellungen.
 */
const CHECK_INTERVAL_MS = 60 * 60 * 1000 // stündlich nach Updates suchen
const needRefresh = ref(false)
let update: ((reload?: boolean) => Promise<void>) | undefined
let started = false

export function startPwa(router: Router): void {
  if (started || isTauri() || import.meta.env.DEV || !('serviceWorker' in navigator)) return
  started = true
  void import('virtual:pwa-register').then(({ registerSW }) => {
    update = registerSW({
      onNeedRefresh: () => { needRefresh.value = true },
      onRegisteredSW: (_url, registration) => {
        if (!registration) return
        const check = () => { if (navigator.onLine) void registration.update().catch(() => {}) }
        setInterval(check, CHECK_INTERVAL_MS)
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
      },
    })
  }).catch(() => { /* ohne Service Worker weiter */ })

  // Automatisch neu laden, sobald ein Update bereitliegt und niemand gerade trainiert/spielt
  watch(
    [needRefresh, () => router.currentRoute.value.name],
    ([ready, route]) => { if (ready && route === 'start') void update?.(true) },
  )
}

export function usePwaUpdate(): { needRefresh: Ref<boolean>; apply: () => Promise<void> } {
  return { needRefresh, apply: async () => { await update?.(true) } }
}
