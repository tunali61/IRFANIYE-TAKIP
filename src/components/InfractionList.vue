<script setup>
import { dayName, formatShort } from '@/lib/dates'
import { formatDuration } from '@/lib/leave'
defineProps({ report: { type: Object, required: true } })
</script>

<template>
  <p v-if="!report.items.length" class="text-sm text-slate-500">Bu hafta kayıtlı kusur yok.</p>
  <ul v-else class="divide-y divide-slate-100 text-sm">
    <li v-for="(i, n) in report.items" :key="n" class="flex items-center justify-between gap-4 py-2">
      <span><span class="font-medium">{{ i.title }}</span>: {{ i.status }}<span class="hint block">{{ formatShort(i.date) }}, {{ dayName(i.date) }}</span></span>
      <span class="whitespace-nowrap tabular-nums" :class="i.excused ? 'text-slate-400' : 'font-medium text-red-700'">{{ i.excused ? 'Affedildi' : `+${formatDuration(i.minutes)}` }}</span>
    </li>
  </ul>
</template>
