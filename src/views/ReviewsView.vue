<script setup>
import { computed, ref } from 'vue'
import { Plus, Trash2 } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { BADGES, REVIEW_SUBJECTS } from '@/lib/constants'
import { today } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'
import ReviewCard from '@/components/ReviewCard.vue'

const data = useData()
const ui = useUi()
const { filter, students } = useStudentFilter()
const form = ref(null)
const CRITERIA = [['participation', 'Derse katılım'], ['homework', 'Ödev ve ezber'], ['behavior', 'Namaz ve uyum']]

const list = computed(() => students.value
  .flatMap((student) => Object.entries(data.recordOf(student.id).reviews ?? {}).map(([id, r]) => ({ id, student, ...r })))
  .sort((a, b) => b.date.localeCompare(a.date)))

const open = () => (form.value = { studentId: '', subject: REVIEW_SUBJECTS[0], date: today(), participation: 5, homework: 5, behavior: 5, score: 90, badges: [], note: '' })
async function save() {
  const { studentId, ...review } = form.value
  if (await ui.run(() => data.addRecord(studentId, 'reviews', review), 'Değerlendirme kaydedildi.')) form.value = null
}
async function remove(r) {
  if (await ui.confirm({ title: 'Değerlendirmeyi sil', message: `${fullName(r.student)} için yazılan değerlendirme silinecek.`, confirmLabel: 'Sil', danger: true }))
    ui.run(() => data.saveRecord(r.student.id, `reviews/${r.id}`, null), 'Silindi.')
}
</script>

<template>
  <PageHeader title="Gelişim karnesi" text="Velilerin kendi panelinde gördüğü hoca değerlendirmeleri."><button type="button" class="btn-primary" @click="open"><Plus class="size-4" />Değerlendirme yaz</button></PageHeader>
  <StudentFilters :filter="filter" />
  <div class="card">
    <ul v-if="list.length" class="divide-y divide-slate-100">
      <li v-for="r in list" :key="r.id" class="flex gap-4 p-4"><div class="min-w-0 flex-1"><StudentName :student="r.student" class="mb-2" /><ReviewCard :review="r" /></div><button type="button" class="btn-icon" aria-label="Sil" @click="remove(r)"><Trash2 class="size-4" /></button></li>
    </ul>
    <EmptyState v-else>Henüz değerlendirme yok.</EmptyState>
  </div>
  <AppModal v-if="form" title="Değerlendirme yaz" @close="form = null">
    <form id="review" class="grid grid-cols-2 gap-4" @submit.prevent="save">
      <label class="col-span-2"><span class="label">Öğrenci</span><select v-model="form.studentId" required class="input"><option value="" disabled>Seçin</option><option v-for="s in data.students" :key="s.id" :value="s.id">{{ s.className }}, {{ fullName(s) }}</option></select></label>
      <label><span class="label">Alan</span><select v-model="form.subject" class="input"><option v-for="s in REVIEW_SUBJECTS" :key="s">{{ s }}</option></select></label>
      <label><span class="label">Tarih</span><input v-model="form.date" type="date" required class="input" /></label>
      <label v-for="[k, l] in CRITERIA" :key="k"><span class="label">{{ l }}</span><select v-model.number="form[k]" class="input"><option v-for="n in [5, 4, 3, 2, 1]" :key="n" :value="n">{{ n }} / 5</option></select></label>
      <label><span class="label">Genel kanaat (100)</span><input v-model.number="form.score" type="number" min="0" max="100" required class="input" /></label>
      <fieldset class="col-span-2"><legend class="label">Rozetler</legend><div class="flex flex-wrap gap-x-4 gap-y-2"><label v-for="b in BADGES" :key="b" class="flex items-center gap-2 text-sm"><input v-model="form.badges" type="checkbox" :value="b" class="size-4 accent-emerald-700" />{{ b }}</label></div></fieldset>
      <label class="col-span-2"><span class="label">Hoca görüşü</span><textarea v-model.trim="form.note" rows="3" class="input" /></label>
    </form>
    <template #footer><button type="button" class="btn-ghost" @click="form = null">Vazgeç</button><button form="review" class="btn-primary">Kaydet</button></template>
  </AppModal>
</template>
