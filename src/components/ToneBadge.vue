<script setup>
defineProps({ tone: { type: String, default: 'slate' } })
const TONES = {
  green: 'bg-emerald-100 text-emerald-800', red: 'bg-red-100 text-red-800', amber: 'bg-amber-100 text-amber-900',
  purple: 'bg-purple-100 text-purple-800', teal: 'bg-teal-100 text-teal-800', sky: 'bg-sky-100 text-sky-800', slate: 'bg-slate-100 text-slate-700',
}
</script>

<template>
  <span class="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums" :class="TONES[tone]"><slot /></span>
</template>
