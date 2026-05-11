<script setup lang="ts">
interface Tab { id: string; to: string; emoji: string; label: string }
defineProps<{ activeTab: string }>()

const tabs: Tab[] = [
  { id: 'today', to: '/today', emoji: '🏠', label: 'Aujourd\'hui' },
  { id: 'exercises', to: '/exercises', emoji: '🏋️', label: 'Exercices' },
  { id: 'programs', to: '/programs', emoji: '📋', label: 'Programmes' },
  { id: 'goals', to: '/goals', emoji: '⚙️', label: 'Objectifs' }
]
</script>

<template>
  <nav
    class="fixed bottom-0 left-0 right-0 bg-base-300 border-t-2 border-primary/30 z-20"
    style="padding-bottom: env(safe-area-inset-bottom);"
  >
    <div class="grid grid-cols-4 max-w-4xl mx-auto">
      <NuxtLink
        v-for="t in tabs"
        :key="t.id"
        :to="t.to"
        class="flex flex-col items-center gap-0.5 py-2 transition-colors"
        :class="activeTab === t.id ? 'text-primary' : 'opacity-70'"
      >
        <span class="text-xl">{{ t.emoji }}</span>
        <span class="text-xs">{{ t.label }}</span>
      </NuxtLink>
    </div>
  </nav>
</template>
