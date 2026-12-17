<script setup>
import { ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { today } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import PeriodNav from '@/components/PeriodNav.vue'

const data = useData()
const ui = useUi()
const date = ref(today())
const form = ref({})
const name = ref('')
watch([date, () => data.dutyOf(date.value)], () => (form.value = { cooks: [], muezzin: '', note: '', ...structuredClone(data.dutyOf(date.value) ?? {}) }), { immediate: true })

function add() {
  const v = name.value.trim()
  if (v && !form.value.cooks.includes(v)) form.value.cooks.push(v)
  name.value = ''
}
function save() {
  add()
  ui.run(() => data.saveDuty(date.value, form.value), 'Görevliler kaydedildi.')
}
</script>

<template>
  <PageHeader title="Günün görevlileri" text="Koridor panosunda gösterilir."><PeriodNav v-model="date" /></PageHeader>
  <form class="card max-w-xl space-y-5 p-5" @submit.prevent="save">
    <datalist id="student-names"><option v-for="s in data.activeStudents" :key="s.id" :value="fullName(s)" /></datalist>
    <div>
      <label class="label" for="cook">Yemekçiler</label>
      <div class="flex gap-2"><input id="cook" v-model="name" list="student-names" class="input" placeholder="Öğrenci adı" @keydown.enter.prevent="add" /><button type="button" class="btn-ghost" @click="add">Ekle</button></div>
      <ul class="mt-2 flex flex-wrap gap-2"><li v-for="(c, i) in form.cooks" :key="c" class="flex items-center gap-1 rounded-lg bg-slate-100 py-1 pr-1 pl-3 text-sm">{{ c }}<button type="button" class="rounded p-1 hover:bg-slate-200" :aria-label="`${c} çıkar`" @click="form.cooks.splice(i, 1)"><X class="size-3.5" /></button></li></ul>
    </div>
    <label class="block"><span class="label">Müezzin</span><input v-model.trim="form.muezzin" list="student-names" class="input" /></label>
    <label class="block"><span class="label">Not</span><input v-model.trim="form.note" class="input" /></label>
    <button class="btn-primary">Kaydet</button>
  </form>
</template>
