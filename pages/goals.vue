<script setup lang="ts">
const { user, isAuthenticated, isLoading, hasAccess, initKeycloak } = useAuth()

const profile = ref<{ id: number; hydrationGoalMl: number; stepsGoal: number; skipGoalSec: number } | null>(null)
const form = ref({ hydrationGoalMl: 2000, stepsGoal: 10000, skipGoalSec: 600 })
const isSaving = ref(false)
const successMsg = ref('')
const errorMsg = ref('')

async function loadProfile() {
  if (!user.value?.id) return
  try {
    profile.value = await $fetch('/api/profile/me', {
      method: 'POST',
      body: { keycloakUserId: user.value.id }
    }) as any
    if (profile.value) {
      form.value = {
        hydrationGoalMl: profile.value.hydrationGoalMl,
        stepsGoal: profile.value.stepsGoal,
        skipGoalSec: profile.value.skipGoalSec
      }
    }
  } catch (e: any) {
    errorMsg.value = e.data?.message || 'Erreur'
  }
}

async function saveGoals() {
  if (!user.value?.id) return
  isSaving.value = true
  successMsg.value = ''
  errorMsg.value = ''
  try {
    profile.value = await $fetch('/api/profile/goals', {
      method: 'PUT',
      body: { keycloakUserId: user.value.id, ...form.value }
    }) as any
    successMsg.value = 'Objectifs enregistrés'
    setTimeout(() => { successMsg.value = '' }, 3000)
  } catch (e: any) {
    errorMsg.value = e.data?.message || 'Erreur'
  } finally {
    isSaving.value = false
  }
}

const isAuthorized = computed(() => isAuthenticated.value && hasAccess.value)

onMounted(async () => {
  await initKeycloak()
  if (isAuthorized.value) await loadProfile()
})
</script>

<template>
  <main class="min-h-screen p-4 pb-24 bg-base-100">
    <header class="mb-4 max-w-2xl mx-auto flex items-center justify-between">
      <a href="https://cyriongames.fr" class="btn btn-ghost btn-sm">← Portail</a>
      <h1 class="text-lg font-bold">⚙️ Objectifs quotidiens</h1>
      <span class="w-8"></span>
    </header>

    <div v-if="isLoading" class="text-center py-12"><span class="loading loading-spinner loading-lg"></span></div>

    <div v-else-if="!isAuthorized" class="text-center py-12 opacity-70">
      Connexion requise. <NuxtLink to="/" class="link">Aller à l'accueil</NuxtLink>
    </div>

    <div v-else class="max-w-md mx-auto space-y-4">
      <div v-if="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
      <div v-if="successMsg" class="alert alert-success">{{ successMsg }}</div>

      <div class="card bg-base-200 shadow">
        <div class="card-body space-y-3">
          <label class="form-control">
            <div class="label">
              <span class="label-text">💧 Hydratation (ml/jour)</span>
            </div>
            <input v-model.number="form.hydrationGoalMl" type="number" class="input input-bordered" min="0" />
          </label>

          <label class="form-control">
            <div class="label">
              <span class="label-text">🚶 Pas / jour</span>
            </div>
            <input v-model.number="form.stepsGoal" type="number" class="input input-bordered" min="0" />
          </label>

          <label class="form-control">
            <div class="label">
              <span class="label-text">⏱️ Corde à sauter (sec/jour)</span>
            </div>
            <input v-model.number="form.skipGoalSec" type="number" class="input input-bordered" min="0" />
            <p class="text-xs opacity-60 mt-1">Astuce : 600 = 10 min</p>
          </label>

          <button class="btn btn-primary w-full" :disabled="isSaving" @click="saveGoals">
            <span v-if="isSaving" class="loading loading-spinner loading-sm"></span>
            Enregistrer
          </button>
        </div>
      </div>
    </div>

    <BottomNav active-tab="goals" v-if="isAuthorized" />
  </main>
</template>
