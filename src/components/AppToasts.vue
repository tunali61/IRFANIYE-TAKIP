<script setup>
import { useUi } from '@/stores/ui'
const ui = useUi()
</script>

<template>
  <div class="no-print pointer-events-none fixed inset-x-4 bottom-4 z-60 flex flex-col items-center gap-2" aria-live="polite">
    <div v-for="t in ui.toasts" :key="t.id" class="max-w-md rounded-lg px-4 py-2.5 text-sm text-white shadow-lg" :class="t.tone === 'error' ? 'bg-red-700' : 'bg-slate-900'">
      {{ t.message }}
    </div>
  </div>
</template>
