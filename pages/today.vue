<script setup lang="ts">
const { isAuthenticated, user, isLoading, hasAccess, initKeycloak, login, logout } = useAuth()

interface HydrationEntry { id: number; kind: string; amountMl: number; createdAt: string }
interface StepsEntry { id: number; steps: number }
interface ExerciseSummary { id: number; name: string; emoji: string; type: string; defaultSets: number | null; defaultReps: number | null; defaultWeightKg: number | null; defaultDurationSec: number | null }
interface ExerciseLog { id: number; exerciseId: number; sets: number | null; reps: number | null; weightKg: number | null; durationSec: number | null; exercise: ExerciseSummary; createdAt: string }
interface SkipEntry { id: number; durationSec: number; jumps: number | null; createdAt: string }
interface ProfileData { id: number; hydrationGoalMl: number; stepsGoal: number; skipGoalSec: number }
interface ProgramItem { id: number; exerciseId: number; sets: number | null; reps: number | null; weightKg: number | null; durationSec: number | null; exercise: ExerciseSummary }
interface Program { id: number; name: string; emoji: string; daysOfWeek: string | null; items: ProgramItem[] }

const profile = ref<ProfileData | null>(null)
const hydration = ref<HydrationEntry[]>([])
const stepsLog = ref<StepsEntry | null>(null)
const exerciseLogs = ref<ExerciseLog[]>([])
const skipLogs = ref<SkipEntry[]>([])
const programs = ref<Program[]>([])
const loading = ref(false)
const errorMsg = ref('')

const today = ref<string>(new Date().toISOString().slice(0, 10))

// Quick-add buttons
const waterPresets = [150, 250, 330, 500]
const teaPresets = [200, 250]
const coffeePresets = [100, 150]
const skipPresets = [60, 120, 300, 600] // seconds

// Modal exercice
const showExerciseModal = ref(false)
const exerciseForm = ref<{ exerciseId: number; sets: number | null; reps: number | null; weightKg: number | null; durationSec: number | null }>({
  exerciseId: 0, sets: null, reps: null, weightKg: null, durationSec: null
})
const exerciseModalLabel = ref('')

// Steps input
const stepsInput = ref(0)
const isSavingSteps = ref(false)

const todayHydrationTotal = computed(() => hydration.value.reduce((s, h) => s + h.amountMl, 0))
const hydrationByKind = computed(() => {
  const out: Record<string, number> = { water: 0, tea: 0, coffee: 0 }
  for (const h of hydration.value) {
    if (out[h.kind] !== undefined) out[h.kind] += h.amountMl
    else out[h.kind] = h.amountMl
  }
  return out
})

const todaySkipTotal = computed(() => skipLogs.value.reduce((s, e) => s + e.durationSec, 0))

const dayOfWeek = computed(() => {
  // 1=Monday..7=Sunday
  const d = new Date(today.value + 'T00:00:00Z')
  const jsDay = d.getUTCDay() // 0=Sun..6=Sat
  return jsDay === 0 ? 7 : jsDay
})

const todaysProgram = computed<Program | null>(() => {
  return programs.value.find(p => {
    if (!p.daysOfWeek) return false
    return p.daysOfWeek.split(',').map(s => s.trim()).includes(String(dayOfWeek.value))
  }) || null
})

const doneExerciseIds = computed(() => new Set(exerciseLogs.value.map(l => l.exerciseId)))

function fmtPct(value: number, target: number): number {
  if (!target) return 0
  return Math.min(100, Math.round((value / target) * 100))
}

function fmtSec(sec: number): string {
  if (sec < 60) return `${sec}s`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s === 0 ? `${m}min` : `${m}min ${s}s`
}

function kindEmoji(kind: string): string {
  if (kind === 'water') return '💧'
  if (kind === 'tea') return '🍵'
  if (kind === 'coffee') return '☕'
  return '🥤'
}

async function loadData() {
  if (!user.value?.id) return
  loading.value = true
  errorMsg.value = ''
  try {
    const [todayRes, programsRes] = await Promise.all([
      $fetch('/api/logs/today', { query: { keycloakUserId: user.value.id, date: today.value } }) as any,
      $fetch('/api/programs', { query: { keycloakUserId: user.value.id } }) as any
    ])
    profile.value = todayRes.profile
    hydration.value = todayRes.hydration
    stepsLog.value = todayRes.steps
    exerciseLogs.value = todayRes.exercises
    skipLogs.value = todayRes.skip
    programs.value = programsRes

    stepsInput.value = stepsLog.value?.steps || 0
  } catch (e: any) {
    errorMsg.value = e.data?.message || 'Erreur de chargement'
  } finally {
    loading.value = false
  }
}

async function addHydration(kind: 'water' | 'tea' | 'coffee', amountMl: number) {
  if (!user.value?.id || amountMl <= 0) return
  await $fetch('/api/logs/hydration', {
    method: 'POST',
    body: { keycloakUserId: user.value.id, kind, amountMl, date: today.value }
  })
  await loadData()
}

async function deleteHydration(id: number) {
  if (!user.value?.id) return
  await $fetch(`/api/logs/hydration/${id}`, {
    method: 'DELETE',
    body: { keycloakUserId: user.value.id }
  })
  await loadData()
}

async function saveSteps() {
  if (!user.value?.id) return
  isSavingSteps.value = true
  try {
    await $fetch('/api/logs/steps', {
      method: 'PUT',
      body: { keycloakUserId: user.value.id, steps: stepsInput.value, date: today.value }
    })
    await loadData()
  } finally {
    isSavingSteps.value = false
  }
}

function openExerciseModal(item: ProgramItem | ExerciseSummary) {
  // item peut venir d'un programme (overrides) ou directement d'un exercice
  const isProgramItem = 'exercise' in item
  const ex: ExerciseSummary = isProgramItem ? (item as ProgramItem).exercise : (item as ExerciseSummary)
  const overrides: ProgramItem | null = isProgramItem ? (item as ProgramItem) : null

  exerciseForm.value = {
    exerciseId: ex.id,
    sets: overrides?.sets ?? ex.defaultSets,
    reps: overrides?.reps ?? ex.defaultReps,
    weightKg: overrides?.weightKg ?? ex.defaultWeightKg,
    durationSec: overrides?.durationSec ?? ex.defaultDurationSec
  }
  exerciseModalLabel.value = `${ex.emoji} ${ex.name}`
  showExerciseModal.value = true
}

async function submitExerciseLog() {
  if (!user.value?.id || !exerciseForm.value.exerciseId) return
  await $fetch('/api/logs/exercise', {
    method: 'POST',
    body: {
      keycloakUserId: user.value.id,
      exerciseId: exerciseForm.value.exerciseId,
      sets: exerciseForm.value.sets,
      reps: exerciseForm.value.reps,
      weightKg: exerciseForm.value.weightKg,
      durationSec: exerciseForm.value.durationSec,
      date: today.value
    }
  })
  showExerciseModal.value = false
  await loadData()
}

async function deleteExerciseLog(id: number) {
  if (!user.value?.id) return
  await $fetch(`/api/logs/exercise/${id}`, {
    method: 'DELETE',
    body: { keycloakUserId: user.value.id }
  })
  await loadData()
}

async function addSkip(durationSec: number) {
  if (!user.value?.id) return
  await $fetch('/api/logs/skip', {
    method: 'POST',
    body: { keycloakUserId: user.value.id, durationSec, date: today.value }
  })
  await loadData()
}

async function deleteSkip(id: number) {
  if (!user.value?.id) return
  await $fetch(`/api/logs/skip/${id}`, {
    method: 'DELETE',
    body: { keycloakUserId: user.value.id }
  })
  await loadData()
}

const isAuthorized = computed(() => isAuthenticated.value && hasAccess.value)

onMounted(async () => {
  await initKeycloak()
  if (!isAuthorized.value) return
  if (user.value?.id) {
    await $fetch('/api/profile/me', { method: 'POST', body: { keycloakUserId: user.value.id } })
  }
  await loadData()
})

watch(today, () => {
  if (isAuthorized.value) loadData()
})
</script>

<template>
  <main class="min-h-screen p-4 pb-24 bg-base-100">
    <header class="mb-4 max-w-2xl mx-auto">
      <div class="flex items-center justify-between gap-2">
        <a href="https://cyriongames.fr" class="btn btn-ghost btn-sm">← Portail</a>
        <span v-if="user" class="text-sm opacity-60">{{ user.name }}</span>
        <button class="btn btn-ghost btn-sm" @click="logout">Déconnexion</button>
      </div>
      <div class="text-center mt-2 flex items-center justify-center gap-2">
        <input type="date" v-model="today" class="input input-bordered input-sm w-40" />
      </div>
    </header>

    <div v-if="isLoading" class="text-center py-12">
      <span class="loading loading-spinner loading-lg"></span>
    </div>

    <div v-else-if="!isAuthorized" class="text-center py-12 opacity-70">
      Connexion requise. <NuxtLink to="/" class="link">Aller à l'accueil</NuxtLink>
    </div>

    <div v-else class="max-w-2xl mx-auto space-y-4">
      <div v-if="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

      <!-- Hydratation -->
      <section class="card bg-base-200 shadow">
        <div class="card-body py-3 px-4">
          <div class="flex items-center justify-between mb-2">
            <h2 class="card-title text-base">💧 Hydratation</h2>
            <span class="badge" :class="todayHydrationTotal >= (profile?.hydrationGoalMl || 0) ? 'badge-success' : 'badge-warning'">
              {{ todayHydrationTotal }} / {{ profile?.hydrationGoalMl }} ml
            </span>
          </div>
          <progress class="progress progress-info w-full mb-3" :value="todayHydrationTotal" :max="profile?.hydrationGoalMl || 1"></progress>

          <div class="text-xs opacity-70 mb-2">
            💧 {{ hydrationByKind.water }} ml · 🍵 {{ hydrationByKind.tea }} ml · ☕ {{ hydrationByKind.coffee }} ml
          </div>

          <div class="space-y-2">
            <div>
              <div class="text-xs mb-1 opacity-70">💧 Eau</div>
              <div class="flex flex-wrap gap-1">
                <button v-for="ml in waterPresets" :key="ml" class="btn btn-xs btn-info btn-outline" @click="addHydration('water', ml)">+{{ ml }}ml</button>
              </div>
            </div>
            <div>
              <div class="text-xs mb-1 opacity-70">🍵 Thé</div>
              <div class="flex flex-wrap gap-1">
                <button v-for="ml in teaPresets" :key="ml" class="btn btn-xs btn-outline" @click="addHydration('tea', ml)">+{{ ml }}ml</button>
              </div>
            </div>
            <div>
              <div class="text-xs mb-1 opacity-70">☕ Café</div>
              <div class="flex flex-wrap gap-1">
                <button v-for="ml in coffeePresets" :key="ml" class="btn btn-xs btn-outline" @click="addHydration('coffee', ml)">+{{ ml }}ml</button>
              </div>
            </div>
          </div>

          <div v-if="hydration.length" class="mt-3 pt-2 border-t border-base-300">
            <div class="text-xs opacity-70 mb-1">Entrées du jour</div>
            <ul class="text-sm space-y-1 max-h-40 overflow-y-auto">
              <li v-for="h in hydration" :key="h.id" class="flex items-center justify-between">
                <span>{{ kindEmoji(h.kind) }} {{ h.amountMl }} ml</span>
                <button class="btn btn-ghost btn-xs" @click="deleteHydration(h.id)">×</button>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <!-- Pas -->
      <section class="card bg-base-200 shadow">
        <div class="card-body py-3 px-4">
          <div class="flex items-center justify-between mb-2">
            <h2 class="card-title text-base">🚶 Pas</h2>
            <span class="badge" :class="(stepsLog?.steps || 0) >= (profile?.stepsGoal || 0) ? 'badge-success' : 'badge-warning'">
              {{ stepsLog?.steps || 0 }} / {{ profile?.stepsGoal }}
            </span>
          </div>
          <progress class="progress progress-success w-full mb-3" :value="stepsLog?.steps || 0" :max="profile?.stepsGoal || 1"></progress>
          <div class="flex gap-2">
            <input type="number" v-model.number="stepsInput" class="input input-bordered input-sm flex-1" min="0" placeholder="Nombre de pas" />
            <button class="btn btn-primary btn-sm" :disabled="isSavingSteps" @click="saveSteps">
              <span v-if="isSavingSteps" class="loading loading-spinner loading-xs"></span>
              Enregistrer
            </button>
          </div>
        </div>
      </section>

      <!-- Programme du jour -->
      <section v-if="todaysProgram" class="card bg-base-200 shadow">
        <div class="card-body py-3 px-4">
          <h2 class="card-title text-base mb-2">{{ todaysProgram.emoji }} {{ todaysProgram.name }}</h2>
          <ul class="space-y-2">
            <li v-for="it in todaysProgram.items" :key="it.id" class="flex items-center justify-between gap-2">
              <div class="flex-1 min-w-0">
                <div class="font-medium truncate">{{ it.exercise.emoji }} {{ it.exercise.name }}</div>
                <div class="text-xs opacity-70 truncate">
                  <span v-if="it.sets || it.exercise.defaultSets">{{ it.sets ?? it.exercise.defaultSets }} séries</span>
                  <span v-if="it.reps || it.exercise.defaultReps"> × {{ it.reps ?? it.exercise.defaultReps }} reps</span>
                  <span v-if="it.weightKg ?? it.exercise.defaultWeightKg"> @ {{ it.weightKg ?? it.exercise.defaultWeightKg }} kg</span>
                  <span v-if="it.durationSec ?? it.exercise.defaultDurationSec"> · {{ fmtSec(it.durationSec ?? it.exercise.defaultDurationSec ?? 0) }}</span>
                </div>
              </div>
              <button
                class="btn btn-sm"
                :class="doneExerciseIds.has(it.exerciseId) ? 'btn-success' : 'btn-primary btn-outline'"
                @click="openExerciseModal(it)"
              >
                {{ doneExerciseIds.has(it.exerciseId) ? '✓ Refaire' : 'Loguer' }}
              </button>
            </li>
          </ul>
        </div>
      </section>

      <!-- Logs d'exercices du jour -->
      <section v-if="exerciseLogs.length" class="card bg-base-200 shadow">
        <div class="card-body py-3 px-4">
          <h2 class="card-title text-base mb-2">🏋️ Exercices faits aujourd'hui</h2>
          <ul class="text-sm space-y-1">
            <li v-for="log in exerciseLogs" :key="log.id" class="flex items-center justify-between">
              <span>
                {{ log.exercise.emoji }} <span class="font-medium">{{ log.exercise.name }}</span>
                <span class="opacity-70 ml-2">
                  <span v-if="log.sets">{{ log.sets }}×</span>
                  <span v-if="log.reps">{{ log.reps }}</span>
                  <span v-if="log.weightKg"> @ {{ log.weightKg }}kg</span>
                  <span v-if="log.durationSec"> {{ fmtSec(log.durationSec) }}</span>
                </span>
              </span>
              <button class="btn btn-ghost btn-xs" @click="deleteExerciseLog(log.id)">×</button>
            </li>
          </ul>
        </div>
      </section>

      <!-- Corde à sauter -->
      <section class="card bg-base-200 shadow">
        <div class="card-body py-3 px-4">
          <div class="flex items-center justify-between mb-2">
            <h2 class="card-title text-base">⏱️ Corde à sauter</h2>
            <span class="badge" :class="todaySkipTotal >= (profile?.skipGoalSec || 0) ? 'badge-success' : 'badge-warning'">
              {{ fmtSec(todaySkipTotal) }} / {{ fmtSec(profile?.skipGoalSec || 0) }}
            </span>
          </div>
          <progress class="progress progress-accent w-full mb-3" :value="todaySkipTotal" :max="profile?.skipGoalSec || 1"></progress>
          <div class="flex flex-wrap gap-1">
            <button v-for="s in skipPresets" :key="s" class="btn btn-xs btn-accent btn-outline" @click="addSkip(s)">+{{ fmtSec(s) }}</button>
          </div>
          <ul v-if="skipLogs.length" class="text-sm space-y-1 mt-2">
            <li v-for="s in skipLogs" :key="s.id" class="flex items-center justify-between">
              <span>⏱️ {{ fmtSec(s.durationSec) }}<span v-if="s.jumps" class="opacity-70"> · {{ s.jumps }} sauts</span></span>
              <button class="btn btn-ghost btn-xs" @click="deleteSkip(s.id)">×</button>
            </li>
          </ul>
        </div>
      </section>

      <p v-if="!todaysProgram" class="text-center text-xs opacity-50 mt-4">
        Aucun programme assigné pour aujourd'hui. <NuxtLink to="/programs" class="link">Configurer</NuxtLink>
      </p>
    </div>

    <!-- Modal Log exercice -->
    <dialog :class="['modal', { 'modal-open': showExerciseModal }]">
      <div class="modal-box max-w-sm">
        <h3 class="font-bold text-lg mb-3">Loguer : {{ exerciseModalLabel }}</h3>
        <div class="grid grid-cols-2 gap-2">
          <label class="form-control">
            <span class="label-text text-xs">Séries</span>
            <input type="number" v-model.number="exerciseForm.sets" class="input input-bordered input-sm" min="0" />
          </label>
          <label class="form-control">
            <span class="label-text text-xs">Reps</span>
            <input type="number" v-model.number="exerciseForm.reps" class="input input-bordered input-sm" min="0" />
          </label>
          <label class="form-control">
            <span class="label-text text-xs">Poids (kg)</span>
            <input type="number" v-model.number="exerciseForm.weightKg" class="input input-bordered input-sm" min="0" step="0.5" />
          </label>
          <label class="form-control">
            <span class="label-text text-xs">Durée (sec)</span>
            <input type="number" v-model.number="exerciseForm.durationSec" class="input input-bordered input-sm" min="0" />
          </label>
        </div>
        <div class="modal-action">
          <button class="btn btn-ghost" @click="showExerciseModal = false">Annuler</button>
          <button class="btn btn-primary" @click="submitExerciseLog">Loguer</button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop"><button @click="showExerciseModal = false">close</button></form>
    </dialog>

    <BottomNav active-tab="today" v-if="isAuthorized" />
  </main>
</template>
