<script setup>
import { formatDate } from '@/lib/dates'
import ToneBadge from './ToneBadge.vue'
defineProps({ review: { type: Object, required: true } })
</script>

<template>
  <div class="text-sm">
    <p><span class="font-medium">{{ review.subject }}</span> <span class="tabular-nums">{{ review.score }} / 100</span></p>
    <p v-if="review.note" class="mt-1 text-slate-700">{{ review.note }}</p>
    <div v-if="review.badges?.length" class="mt-2 flex flex-wrap gap-1"><ToneBadge v-for="b in review.badges" :key="b" tone="green">{{ b }}</ToneBadge></div>
    <p class="hint mt-2">Katılım {{ review.participation }}/5, ödev {{ review.homework }}/5, uyum {{ review.behavior }}/5. {{ review.by }}, {{ formatDate(review.date) }}</p>
  </div>
</template>
