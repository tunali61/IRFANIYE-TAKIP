<script setup>
// Gün, hafta veya ay arasında gezinme. Değer her zaman YYYY-AA-GG.
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { addDays, addMonths, dayName, formatDate, formatShort, monthLabel, today, weekRange } from '@/lib/dates'

const props = defineProps({ unit: { type: String, default: 'day' } })
const model = defineModel({ type: String, required: true })

const label = computed(() => {
  if (props.unit === 'month') return monthLabel(model.value)
  if (props.unit === 'week') {
    const w = weekRange(model.value)
    return `${formatShort(w.start)} – ${formatDate(w.end)}`
  }
  return `${formatDate(model.value)}, ${dayName(model.value)}`
})
const isCurrent = computed(() => {
  const t = today()
  if (props.unit === 'month') return model.value.slice(0, 7) === t.slice(0, 7)
  if (props.unit === 'week') return weekRange(model.value).start === weekRange(t).start
  return model.value === t
})
const currentLabel = computed(() => ({ day: 'Bugün', week: 'Bu hafta', month: 'Bu ay' })[props.unit])

function move(n) {
  if (props.unit === 'month') model.value = addMonths(model.value.slice(0, 7), n) + '-01'
  else model.value = addDays(model.value, props.unit === 'week' ? n * 7 : n)
}
</script>

<template>
  <div class="flex items-center gap-1">
    <button type="button" class="btn-icon" aria-label="Önceki" @click="move(-1)"><ChevronLeft class="size-5" /></button>
    <label class="relative rounded-lg px-1 py-1.5 text-sm font-medium tabular-nums focus-within:ring-1 focus-within:ring-emerald-600">
      {{ label }}
      <input type="date" :value="model" class="absolute inset-0 w-full cursor-pointer opacity-0" aria-label="Tarih seç" @click="$event.target.showPicker?.()" @change="$event.target.value && (model = $event.target.value)" />
    </label>
    <button type="button" class="btn-icon" aria-label="Sonraki" @click="move(1)"><ChevronRight class="size-5" /></button>
    <button v-if="!isCurrent" type="button" class="btn-ghost ml-1 py-1.5" @click="model = today()">{{ currentLabel }}</button>
  </div>
</template>
