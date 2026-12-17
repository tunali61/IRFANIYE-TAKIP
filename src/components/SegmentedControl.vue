<script setup>
defineProps({ options: { type: Array, required: true }, label: String })
const model = defineModel()
</script>

<template>
  <div class="flex max-w-full overflow-x-auto rounded-lg bg-slate-200/70 p-1" role="group" :aria-label="label">
    <button v-for="o in options" :key="o.key" type="button" :aria-pressed="model === o.key" class="flex-1 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors" :class="model === o.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'" @click="model = o.key">
      {{ o.label }}
    </button>
  </div>
</template>
