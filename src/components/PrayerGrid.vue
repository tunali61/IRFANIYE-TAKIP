<script setup>
import { PRAYERS, STATUS } from '@/lib/constants'
import { dayName, formatShort } from '@/lib/dates'
import ToneBadge from './ToneBadge.vue'
defineProps({ report: { type: Object, required: true }, dates: { type: Array, required: true } })
</script>

<template>
  <div class="overflow-x-auto">
    <table class="table">
      <thead><tr><th>Gün</th><th v-for="p in PRAYERS" :key="p.key">{{ p.label }}</th></tr></thead>
      <tbody>
        <tr v-for="d in dates" :key="d">
          <td class="whitespace-nowrap">{{ formatShort(d) }} <span class="hint">{{ dayName(d) }}</span></td>
          <td v-for="p in PRAYERS" :key="p.key">
            <ToneBadge v-if="report.grid[d][p.key]" :tone="STATUS[report.grid[d][p.key]].tone">{{ STATUS[report.grid[d][p.key]].label }}</ToneBadge>
            <span v-else class="text-slate-300">–</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
