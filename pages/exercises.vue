<script setup lang="ts">
const { user, isAuthenticated, isLoading, hasAccess, initKeycloak } = useAuth()

interface Exercise {
  id: number
  name: string
  emoji: string
  type: string
  defaultSets: number | null
  defaultReps: number | null
  defaultWeightKg: number | null
  defaultDurationSec: number | null
  notes: string | null
}

const exercises = ref<Exercise[]>([])
const loading = ref(false)
const errorMsg = ref('')

const showModal = ref(false)
const editingId = ref<number | null>(null)
const form = ref<Omit<Exercise, 'id'>>({ name: '', emoji: '💪', type: 'weights', defaultSets: null, defaultReps: null, defaultWeightKg: null, defaultDurationSec: null, notes: null })
const emojiOptions = ['💪', '🏋️', '🤸', '🦵', '🏃', '🚴', '⏱️', '🪨', '🥊', '🧘', '🤾', '⛹️']
const typeLabels: Record<string, string> = { weights: '🏋️ Musculation', calisthenics: '🤸 Calisthénie', cardio: '🏃 Cardio' }

async function loadExercises() {
  if (!user.value?.id) return
  loading.value = true
  errorMsg.value = ''
  try {
    exercises.value = await $fetch('/api/exercises', { query: { keycloakUserId: user.value.id } }) as Exercise[]
  } catch (e: any) {
    errorMsg.value = e.data?.message || 'Erreur de chargement'
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = { name: '', emoji: '💪', type: 'weights', defaultSets: null, defaultReps: null, defaultWeightKg: null, defaultDurationSec: null, notes: null }
  showModal.value = true
}

function openEdit(ex: Exercise) {
  editingId.value = ex.id
  form.value = { ...ex }
  showModal.value = true
}

async function submitForm() {
  if (!user.value?.id || !form.value.name.trim()) return
  const payload = { ...form.value, keycloakUserId: user.value.id }
  if (editingId.value) {
    await $fetch(`/api/exercises/${editingId.value}`, { method: 'PUT', body: payload })
  } else {
    await $fetch('/api/exercises/add', { method: 'POST', body: payload })
  }
  showModal.value = false
  await loadExercises()
}

async function deleteExercise(ex: Exercise) {
  if (!user.value?.id) return
  if (!confirm(`Supprimer "${ex.name}" ?`)) return
  await $fetch(`/api/exercises/${ex.id}`, { method: 'DELETE', body: { keycloakUserId: user.value.id } })
  await loadExercises()
}

const isAuthorized = computed(() => isAuthenticated.value && hasAccess.value)

onMounted(async () => {
  await initKeycloak()
  if (isAuthorized.value) await loadExercises()
})
</script>

<template>
  <main class="min-h-screen p-4 pb-24 bg-base-100">
    <header class="mb-4 max-w-2xl mx-auto flex items-center justify-between">
      <a href="https://cyriongames.fr" class="btn btn-ghost btn-sm">← Portail</a>
      <h1 class="text-lg font-bold">🏋️ Exercices</h1>
      <button class="btn btn-primary btn-sm btn-square" @click="openCreate" :disabled="!isAuthorized" title="Ajouter">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
      </button>
    </header>

    <div v-if="isLoading || loading" class="text-center py-12"><span class="loading loading-spinner loading-lg"></span></div>

    <div v-else-if="!isAuthorized" class="text-center py-12 opacity-70">
      Connexion requise. <NuxtLink to="/" class="link">Aller à l'accueil</NuxtLink>
    </div>

    <div v-else class="max-w-2xl mx-auto space-y-2">
      <div v-if="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
      <div v-if="!exercises.length" class="text-center py-8 opacity-70">
        <p class="text-4xl mb-2">🏋️</p>
        <p>Aucun exercice. Ajoute ton premier.</p>
      </div>
      <ul v-else class="space-y-2">
        <li v-for="ex in exercises" :key="ex.id" class="card bg-base-200 shadow-sm">
          <div class="card-body py-3 px-4">
            <div class="flex items-center justify-between gap-2">
              <div class="flex-1 min-w-0">
                <div class="font-medium truncate">{{ ex.emoji }} {{ ex.name }}</div>
                <div class="text-xs opacity-70 truncate">
                  {{ typeLabels[ex.type] || ex.type }}
                  <span v-if="ex.defaultSets || ex.defaultReps" class="ml-1">
                    · <span v-if="ex.defaultSets">{{ ex.defaultSets }} séries</span><span v-if="ex.defaultReps"> × {{ ex.defaultReps }} reps</span>
                  </span>
                  <span v-if="ex.defaultWeightKg" class="ml-1">@ {{ ex.defaultWeightKg }} kg</span>
                  <span v-if="ex.defaultDurationSec" class="ml-1">· {{ ex.defaultDurationSec }}s</span>
                </div>
              </div>
              <div class="flex gap-1">
                <button class="btn btn-ghost btn-xs" @click="openEdit(ex)">Modifier</button>
                <button class="btn btn-error btn-outline btn-xs" @click="deleteExercise(ex)">×</button>
              </div>
            </div>
          </div>
        </li>
      </ul>
    </div>

    <!-- Modal -->
    <dialog :class="['modal', { 'modal-open': showModal }]">
      <div class="modal-box max-w-md">
        <h3 class="font-bold text-lg mb-3">{{ editingId ? 'Modifier' : 'Nouvel exercice' }}</h3>

        <div class="space-y-3">
          <label class="form-control">
            <span class="label-text">Nom *</span>
            <input v-model="form.name" type="text" class="input input-bordered" placeholder="Ex: Pompes, Squats..." />
          </label>

          <label class="form-control">
            <span class="label-text">Type *</span>
            <select v-model="form.type" class="select select-bordered">
              <option value="weights">🏋️ Musculation</option>
              <option value="calisthenics">🤸 Calisthénie</option>
              <option value="cardio">🏃 Cardio</option>
            </select>
          </label>

          <div>
            <span class="label-text">Emoji</span>
            <div class="flex flex-wrap gap-1 mt-1">
              <button v-for="e in emojiOptions" :key="e" type="button"
                class="btn btn-sm"
                :class="form.emoji === e ? 'btn-primary' : 'btn-ghost'"
                @click="form.emoji = e">{{ e }}</button>
            </div>
          </div>

          <div class="divider text-xs">Spec par défaut (pré-remplissage)</div>

          <div class="grid grid-cols-2 gap-2">
            <label class="form-control">
              <span class="label-text text-xs">Séries</span>
              <input v-model.number="form.defaultSets" type="number" class="input input-bordered input-sm" min="0" />
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Reps</span>
              <input v-model.number="form.defaultReps" type="number" class="input input-bordered input-sm" min="0" />
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Poids (kg)</span>
              <input v-model.number="form.defaultWeightKg" type="number" class="input input-bordered input-sm" min="0" step="0.5" />
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Durée (sec)</span>
              <input v-model.number="form.defaultDurationSec" type="number" class="input input-bordered input-sm" min="0" />
            </label>
          </div>

          <label class="form-control">
            <span class="label-text text-xs">Notes</span>
            <input v-model="form.notes" type="text" class="input input-bordered input-sm" placeholder="Optionnel" />
          </label>
        </div>

        <div class="modal-action">
          <button class="btn btn-ghost" @click="showModal = false">Annuler</button>
          <button class="btn btn-primary" :disabled="!form.name.trim()" @click="submitForm">{{ editingId ? 'Enregistrer' : 'Créer' }}</button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop"><button @click="showModal = false">close</button></form>
    </dialog>

    <BottomNav active-tab="exercises" v-if="isAuthorized" />
  </main>
</template>
