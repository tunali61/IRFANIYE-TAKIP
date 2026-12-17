<script setup>
defineProps({ label: String, value: [String, Number], note: String })
</script>

<template>
  <div class="card px-4 py-3">
    <p class="text-sm text-slate-500">{{ label }}</p>
    <p class="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{{ value }}</p>
    <p v-if="note" class="hint mt-0.5">{{ note }}</p>
  </div>
</template>
