import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { db, START_LEVEL, type ExerciseId, type ExerciseUse, type Level, type Profile, type Skill } from '@/db/database'
import { EXERCISE_IDS } from '@/exercises/registry'

export type ProfileSymbol = 'flower' | 'sun' | 'bird' | 'cat' | 'anchor' | 'coffee'
export const PROFILE_SYMBOLS: readonly { id: ProfileSymbol; label: string }[] = [
  { id: 'flower', label: 'Blume' },
  { id: 'sun', label: 'Sonne' },
  { id: 'bird', label: 'Vogel' },
  { id: 'cat', label: 'Katze' },
  { id: 'anchor', label: 'Anker' },
  { id: 'coffee', label: 'Kaffeetasse' },
]

export const useProfileStore = defineStore('profile', () => {
  const profiles = shallowRef<Profile[]>([])
  const currentId = ref<number | null>(null)
  const skills = ref(new Map<ExerciseId, Skill>())

  const current = computed(() => profiles.value.find((p) => p.id === currentId.value) ?? null)

  async function load(): Promise<void> {
    profiles.value = await db.profiles.orderBy('id').toArray()
  }

  async function create(name: string, icon: ProfileSymbol): Promise<number> {
    const id = await db.profiles.add({ name: name.trim(), icon, color: icon, createdAt: Date.now() })
    await load()
    return id
  }

  async function remove(id: number): Promise<void> {
    await db.deleteProfile(id)
    if (currentId.value === id) currentId.value = null
    await load()
  }

  /** Wählt ein Profil und lädt die Niveaus; fehlende Übungen starten auf Niveau 2. */
  async function select(id: number, now = Date.now()): Promise<void> {
    const stored = await db.skills.where('profileId').equals(id).toArray()
    const map = new Map(stored.map((s) => [s.exercise, s]))
    const fresh: Skill[] = []
    for (const exercise of EXERCISE_IDS) {
      if (map.has(exercise)) continue
      const s: Skill = { profileId: id, exercise, level: START_LEVEL, streak: 0, lastAt: now }
      map.set(exercise, s); fresh.push(s)
    }
    if (fresh.length) await db.skills.bulkPut(fresh)
    skills.value = map
    currentId.value = id
  }

  function levelOf(exercise: ExerciseId): Level {
    return skills.value.get(exercise)?.level ?? 2
  }

  /** Merkt sich, wann die Übung zuletzt geübt wurde. Das Niveau bleibt unverändert. */
  async function markPracticed(exercise: ExerciseId, now = Date.now()): Promise<void> {
    const s = skills.value.get(exercise)
    if (!s) throw new Error('Kein Profil gewählt')
    const updated: Skill = { ...s, lastAt: now }
    skills.value.set(exercise, updated)
    await db.skills.put(updated)
  }

  /** Begleitperson: Niveau direkt setzen bzw. festhalten. */
  async function setLevel(exercise: ExerciseId, level: Level, locked?: boolean): Promise<Skill> {
    const s = skills.value.get(exercise)
    if (!s) throw new Error('Kein Profil gewählt')
    const updated: Skill = { ...s, level, streak: 0, ...(locked !== undefined && { locked }) }
    skills.value.set(exercise, updated)
    await db.skills.put(updated)
    return updated
  }

  function isLocked(exercise: ExerciseId): boolean {
    return !!skills.value.get(exercise)?.locked
  }

  function useOf(exercise: ExerciseId): ExerciseUse {
    return skills.value.get(exercise)?.use ?? 'normal'
  }

  /** Übungen fürs tägliche Training: ohne „nicht benutzen“; sind alle aus, dann doch alle. */
  function activeExercises(): ExerciseId[] {
    const on = EXERCISE_IDS.filter((e) => useOf(e) !== 'off')
    return on.length ? on : [...EXERCISE_IDS]
  }

  function favorites(): ExerciseId[] {
    return EXERCISE_IDS.filter((e) => useOf(e) === 'favorite')
  }

  /** Begleitperson (Verwaltung): Übung als Favorit markieren oder nicht benutzen, für ein beliebiges Profil. */
  async function setUse(profileId: number, exercise: ExerciseId, use: ExerciseUse, now = Date.now()): Promise<Skill> {
    const stored = await db.skills.get([profileId, exercise])
    const updated: Skill = { ...(stored ?? { profileId, exercise, level: START_LEVEL, streak: 0, lastAt: now }), use }
    await db.skills.put(updated)
    if (currentId.value === profileId) skills.value.set(exercise, updated)
    return updated
  }

  /** Hat das Profil schon einmal trainiert? Neue Profile starten betreut. */
  async function hasSessions(id: number): Promise<boolean> {
    return (await db.sessions.where('profileId').equals(id).count()) > 0
  }

  /** Fürs Aufwärmen: meistgeübte Übung unter den Favoriten (falls markiert), sonst unter den benutzten Übungen. */
  async function favorite(): Promise<ExerciseId | undefined> {
    if (currentId.value == null) return undefined
    const pool = favorites().length ? favorites() : activeExercises()
    const counts = new Map<ExerciseId, number>(pool.map((e) => [e, 0]))
    await db.attempts.where('profileId').equals(currentId.value).each((a) => {
      if (counts.has(a.exercise)) counts.set(a.exercise, counts.get(a.exercise)! + 1)
    })
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
    // ohne bisherige Versuche: erster Favorit bzw. Planer-Standard
    return best && (best[1] > 0 || favorites().length) ? best[0] : undefined
  }
  return { profiles, current, currentId, skills, load, create, remove, select, levelOf, markPracticed, favorite, setLevel, isLocked, hasSessions, useOf, activeExercises, favorites, setUse }
})
