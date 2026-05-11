<script setup lang="ts">
const { user, isAuthenticated, isLoading, hasAccess, initKeycloak } = useAuth()

interface Exercise { id: number; name: string; emoji: string; type: string; defaultSets: number | null; defaultReps: number | null; defaultWeightKg: number | null; defaultDurationSec: number | null }
interface ProgramItem { id: number; exerciseId: number; sets: number | null; reps: number | null; weightKg: number | null; durationSec: number | null; exercise: Exercise }
interface Program { id: number; name: string; emoji: string; daysOfWeek: string | null; items: ProgramItem[] }

const programs = ref<Program[]>([])
const exercises = ref<Exercise[]>([])
const loading = ref(false)
const errorMsg = ref('')

const showProgramModal = ref(false)
const editingProgramId = ref<number | null>(null)
const programForm = ref<{ name: string; emoji: string; daysOfWeek: string[] }>({ name: '', emoji: '📋', daysOfWeek: [] })
const dayLabels = [
  { id: '1', label: 'L' },
  { id: '2', label: 'M' },
  { id: '3', label: 'M' },
  { id: '4', label: 'J' },
  { id: '5', label: 'V' },
  { id: '6', label: 'S' },
  { id: '7', label: 'D' }
]
const programEmojiOptions = ['📋', '💪', '🏋️', '🤸', '🏃', '🦵', '🔥', '⚡', '🌅', '🌙']

const showItemModal = ref(false)
const itemProgramId = ref<number | null>(null)
const editingItemId = ref<number | null>(null)
const itemForm = ref<{ exerciseId: number; sets: number | null; reps: number | null; weightKg: number | null; durationSec: number | null }>({ exerciseId: 0, sets: null, reps: null, weightKg: null, durationSec: null })

async function loadAll() {
  if (!user.value?.id) return
  loading.value = true
  errorMsg.value = ''
  try {
    const [progs, exs] = await Promise.all([
      $fetch('/api/programs', { query: { keycloakUserId: user.value.id } }) as any,
      $fetch('/api/exercises', { query: { keycloakUserId: user.value.id } }) as any
    ])
    programs.value = progs
    exercises.value = exs
  } catch (e: any) {
    errorMsg.value = e.data?.message || 'Erreur de chargement'
  } finally {
    loading.value = false
  }
}

function openCreateProgram() {
  editingProgramId.value = null
  programForm.value = { name: '', emoji: '📋', daysOfWeek: [] }
  showProgramModal.value = true
}

function openEditProgram(p: Program) {
  editingProgramId.value = p.id
  programForm.value = {
    name: p.name,
    emoji: p.emoji,
    daysOfWeek: p.daysOfWeek ? p.daysOfWeek.split(',').map(s => s.trim()) : []
  }
  showProgramModal.value = true
}

function toggleDay(d: string) {
  const i = programForm.value.daysOfWeek.indexOf(d)
  if (i >= 0) programForm.value.daysOfWeek.splice(i, 1)
  else programForm.value.daysOfWeek.push(d)
  programForm.value.daysOfWeek.sort()
}

async function submitProgram() {
  if (!user.value?.id || !programForm.value.name.trim()) return
  const payload = {
    keycloakUserId: user.value.id,
    name: programForm.value.name.trim(),
    emoji: programForm.value.emoji,
    daysOfWeek: programForm.value.daysOfWeek.length ? programForm.value.daysOfWeek.join(',') : null
  }
  if (editingProgramId.value) {
    await $fetch(`/api/programs/${editingProgramId.value}`, { method: 'PUT', body: payload })
  } else {
    await $fetch('/api/programs/add', { method: 'POST', body: payload })
  }
  showProgramModal.value = false
  await loadAll()
}

async function deleteProgram(p: Program) {
  if (!user.value?.id) return
  if (!confirm(`Supprimer le programme "${p.name}" ?`)) return
  await $fetch(`/api/programs/${p.id}`, { method: 'DELETE', body: { keycloakUserId: user.value.id } })
  await loadAll()
}

function openCreateItem(programId: number) {
  itemProgramId.value = programId
  editingItemId.value = null
  itemForm.value = { exerciseId: exercises.value[0]?.id || 0, sets: null, reps: null, weightKg: null, durationSec: null }
  showItemModal.value = true
}

function openEditItem(programId: number, item: ProgramItem) {
  itemProgramId.value = programId
  editingItemId.value = item.id
  itemForm.value = {
    exerciseId: item.exerciseId,
    sets: item.sets,
    reps: item.reps,
    weightKg: item.weightKg,
    durationSec: item.durationSec
  }
  showItemModal.value = true
}

async function submitItem() {
  if (!user.value?.id || !itemProgramId.value || !itemForm.value.exerciseId) return
  const payload = {
    keycloakUserId: user.value.id,
    exerciseId: itemForm.value.exerciseId,
    sets: itemForm.value.sets,
    reps: itemForm.value.reps,
    weightKg: itemForm.value.weightKg,
    durationSec: itemForm.value.durationSec
  }
  if (editingItemId.value) {
    await $fetch(`/api/programs/${itemProgramId.value}/items/${editingItemId.value}`, { method: 'PUT', body: payload })
  } else {
    await $fetch(`/api/programs/${itemProgramId.value}/items`, { method: 'POST', body: payload })
  }
  showItemModal.value = false
  await loadAll()
}

async function deleteItem(programId: number, itemId: number) {
  if (!user.value?.id) return
  if (!confirm('Retirer cet exercice du programme ?')) return
  await $fetch(`/api/programs/${programId}/items/${itemId}`, { method: 'DELETE', body: { keycloakUserId: user.value.id } })
  await loadAll()
}

function daysSummary(csv: string | null): string {
  if (!csv) return 'Aucun jour'
  const map: Record<string, string> = { '1': 'Lun', '2': 'Mar', '3': 'Mer', '4': 'Jeu', '5': 'Ven', '6': 'Sam', '7': 'Dim' }
  return csv.split(',').map(d => map[d.trim()] || d).join(' · ')
}

const isAuthorized = computed(() => isAuthenticated.value && hasAccess.value)

onMounted(async () => {
  await initKeycloak()
  if (isAuthorized.value) await loadAll()
})
</script>

<template>
  <main class="min-h-screen p-4 pb-24 bg-base-100">
    <header class="mb-4 max-w-2xl mx-auto flex items-center justify-between">
      <a href="https://cyriongames.fr" class="btn btn-ghost btn-sm">← Portail</a>
      <h1 class="text-lg font-bold">📋 Programmes</h1>
      <button class="btn btn-primary btn-sm btn-square" @click="openCreateProgram" :disabled="!isAuthorized" title="Nouveau programme">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
      </button>
    </header>

    <div v-if="isLoading || loading" class="text-center py-12"><span class="loading loading-spinner loading-lg"></span></div>

    <div v-else-if="!isAuthorized" class="text-center py-12 opacity-70">
      Connexion requise. <NuxtLink to="/" class="link">Aller à l'accueil</NuxtLink>
    </div>

    <div v-else class="max-w-2xl mx-auto space-y-3">
      <div v-if="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
      <div v-if="!programs.length" class="text-center py-8 opacity-70">
        <p class="text-4xl mb-2">📋</p>
        <p>Aucun programme.</p>
      </div>
      <div v-else v-for="p in programs" :key="p.id" class="card bg-base-200 shadow-sm">
        <div class="card-body py-3 px-4">
          <div class="flex items-center justify-between mb-2">
            <div class="flex-1 min-w-0">
              <div class="font-medium">{{ p.emoji }} {{ p.name }}</div>
              <div class="text-xs opacity-70">{{ daysSummary(p.daysOfWeek) }}</div>
            </div>
            <div class="flex gap-1">
              <button class="btn btn-ghost btn-xs" @click="openEditProgram(p)">Modifier</button>
              <button class="btn btn-error btn-outline btn-xs" @click="deleteProgram(p)">×</button>
            </div>
          </div>

          <ul v-if="p.items.length" class="space-y-1 text-sm">
            <li v-for="it in p.items" :key="it.id" class="flex items-center justify-between gap-2 py-1 border-t border-base-300">
              <span class="truncate">
                {{ it.exercise.emoji }} {{ it.exercise.name }}
                <span class="opacity-60 text-xs ml-1">
                  <span v-if="it.sets ?? it.exercise.defaultSets">{{ it.sets ?? it.exercise.defaultSets }}×</span>
                  <span v-if="it.reps ?? it.exercise.defaultReps">{{ it.reps ?? it.exercise.defaultReps }}</span>
                  <span v-if="it.weightKg ?? it.exercise.defaultWeightKg"> @ {{ it.weightKg ?? it.exercise.defaultWeightKg }}kg</span>
                  <span v-if="it.durationSec ?? it.exercise.defaultDurationSec"> · {{ it.durationSec ?? it.exercise.defaultDurationSec }}s</span>
                </span>
              </span>
              <div class="flex gap-1">
                <button class="btn btn-ghost btn-xs" @click="openEditItem(p.id, it)">✎</button>
                <button class="btn btn-ghost btn-xs" @click="deleteItem(p.id, it.id)">×</button>
              </div>
            </li>
          </ul>

          <button class="btn btn-sm btn-ghost mt-2" @click="openCreateItem(p.id)" :disabled="!exercises.length">
            + Ajouter un exercice
          </button>
        </div>
      </div>

      <p v-if="!exercises.length" class="text-center text-xs opacity-50">
        Aucun exercice disponible. <NuxtLink to="/exercises" class="link">En créer</NuxtLink>
      </p>
    </div>

    <!-- Modal Program -->
    <dialog :class="['modal', { 'modal-open': showProgramModal }]">
      <div class="modal-box max-w-md">
        <h3 class="font-bold text-lg mb-3">{{ editingProgramId ? 'Modifier programme' : 'Nouveau programme' }}</h3>
        <div class="space-y-3">
          <label class="form-control">
            <span class="label-text">Nom *</span>
            <input v-model="programForm.name" type="text" class="input input-bordered" placeholder="Ex: Push, Pull, Cardio..." />
          </label>
          <div>
            <span class="label-text">Emoji</span>
            <div class="flex flex-wrap gap-1 mt-1">
              <button v-for="e in programEmojiOptions" :key="e" type="button"
                class="btn btn-sm" :class="programForm.emoji === e ? 'btn-primary' : 'btn-ghost'"
                @click="programForm.emoji = e">{{ e }}</button>
            </div>
          </div>
          <div>
            <span class="label-text">Jours de la semaine</span>
            <div class="flex gap-1 mt-1">
              <button v-for="d in dayLabels" :key="d.id" type="button"
                class="btn btn-sm btn-circle"
                :class="programForm.daysOfWeek.includes(d.id) ? 'btn-primary' : 'btn-ghost'"
                @click="toggleDay(d.id)">{{ d.label }}</button>
            </div>
          </div>
        </div>
        <div class="modal-action">
          <button class="btn btn-ghost" @click="showProgramModal = false">Annuler</button>
          <button class="btn btn-primary" :disabled="!programForm.name.trim()" @click="submitProgram">{{ editingProgramId ? 'Enregistrer' : 'Créer' }}</button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop"><button @click="showProgramModal = false">close</button></form>
    </dialog>

    <!-- Modal Item -->
    <dialog :class="['modal', { 'modal-open': showItemModal }]">
      <div class="modal-box max-w-md">
        <h3 class="font-bold text-lg mb-3">{{ editingItemId ? 'Modifier exercice' : 'Ajouter au programme' }}</h3>
        <div class="space-y-3">
          <label class="form-control">
            <span class="label-text">Exercice *</span>
            <select v-model.number="itemForm.exerciseId" class="select select-bordered">
              <option v-for="e in exercises" :key="e.id" :value="e.id">{{ e.emoji }} {{ e.name }}</option>
            </select>
          </label>
          <div class="divider text-xs">Override (laisse vide pour utiliser les defaults)</div>
          <div class="grid grid-cols-2 gap-2">
            <label class="form-control">
              <span class="label-text text-xs">Séries</span>
              <input v-model.number="itemForm.sets" type="number" class="input input-bordered input-sm" min="0" />
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Reps</span>
              <input v-model.number="itemForm.reps" type="number" class="input input-bordered input-sm" min="0" />
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Poids (kg)</span>
              <input v-model.number="itemForm.weightKg" type="number" class="input input-bordered input-sm" min="0" step="0.5" />
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Durée (sec)</span>
              <input v-model.number="itemForm.durationSec" type="number" class="input input-bordered input-sm" min="0" />
            </label>
          </div>
        </div>
        <div class="modal-action">
          <button class="btn btn-ghost" @click="showItemModal = false">Annuler</button>
          <button class="btn btn-primary" :disabled="!itemForm.exerciseId" @click="submitItem">{{ editingItemId ? 'Enregistrer' : 'Ajouter' }}</button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop"><button @click="showItemModal = false">close</button></form>
    </dialog>

    <BottomNav active-tab="programs" v-if="isAuthorized" />
  </main>
</template>
