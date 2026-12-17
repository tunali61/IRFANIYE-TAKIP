<script setup>
import { Search } from '@lucide/vue'
import { useData } from '@/stores/data'
defineProps({ filter: { type: Object, required: true } })
const data = useData()
</script>

<template>
  <div class="no-print mb-4 flex flex-wrap items-center gap-2">
    <label class="relative min-w-48 flex-1 sm:max-w-xs">
      <Search class="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
      <input v-model="filter.search" type="search" class="input pl-9" placeholder="Ad, no veya oda ara" aria-label="Öğrenci ara" />
    </label>
    <select v-model="filter.className" class="input w-auto" aria-label="Sınıf">
      <option value="">Tüm sınıflar</option>
      <option v-for="c in data.classes" :key="c">{{ c }}</option>
    </select>
    <select v-if="data.staffList.length" v-model="filter.staffId" class="input w-auto" aria-label="Hoca">
      <option value="">Tüm hocalar</option>
      <option v-for="s in data.staffList" :key="s.id" :value="s.id">{{ s.name }}</option>
    </select>
    <slot />
  </div>
</template>
