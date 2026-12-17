<script setup>
defineProps({ title: String, text: String })
</script>

<template>
  <header class="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 class="text-xl font-semibold text-slate-900">{{ title }}</h1>
      <p v-if="text" class="mt-0.5 text-sm text-slate-500">{{ text }}</p>
    </div>
    <div class="no-print flex flex-wrap items-center gap-2"><slot /></div>
  </header>
</template>
