<script setup lang="ts">
const { isAuthenticated, user, isLoading, hasAccess, initKeycloak, login, logout } = useAuth()

onMounted(async () => {
  await initKeycloak()
  if (isAuthenticated.value && hasAccess.value) {
    await navigateTo('/today')
  }
})
</script>

<template>
  <div class="min-h-screen bg-base-200 flex flex-col items-center justify-center p-4">
    <header class="text-center mb-6">
      <h1 class="text-4xl font-bold text-primary mb-2">🦵 Gambettes</h1>
      <p class="opacity-70">Suivi de ton activité physique au quotidien</p>
    </header>

    <div v-if="isLoading" class="loading loading-spinner loading-lg"></div>

    <template v-else>
      <div v-if="!isAuthenticated" class="card bg-base-100 shadow-xl max-w-sm w-full">
        <div class="card-body items-center text-center">
          <p>Connecte-toi pour accéder à ton suivi.</p>
          <div class="card-actions">
            <button class="btn btn-primary" @click="login">Se connecter</button>
            <a href="https://cyriongames.fr" class="btn btn-ghost">Portail</a>
          </div>
        </div>
      </div>

      <div v-else-if="!hasAccess" class="card bg-base-100 shadow-xl max-w-sm w-full">
        <div class="card-body items-center text-center">
          <p class="text-warning">Tu n'as pas le rôle <code>gambettes.access</code>.</p>
          <p class="text-sm opacity-70">Demande à un administrateur de te l'attribuer.</p>
          <div class="card-actions">
            <button class="btn btn-ghost" @click="logout">Déconnexion</button>
            <a href="https://cyriongames.fr" class="btn btn-primary">Portail</a>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
