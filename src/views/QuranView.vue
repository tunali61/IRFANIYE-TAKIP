<script setup>
import { computed, reactive, ref } from 'vue'
import { MessageCircle, BookCheck } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { useNotify } from '@/composables/useNotify'
import { quranStats, TOTAL_PAGES } from '@/lib/quran'
import { formatDateTime } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import EmptyState from '@/components/EmptyState.vue'

const data = useData()
const ui = useUi()
const notify = useNotify()
const { filter, students } = useStudentFilter()
const view = ref('students')
const sort = ref('class')
const drafts = reactive({})

const rows = computed(() => {
  const list = students.value.map((student) => {
    const quran = data.recordOf(student.id).quran
    return { student, quran, stats: quranStats(quran) }
  })
  return sort.value === 'pages' ? list.sort((a, b) => b.stats.lifetime - a.stats.lifetime) : list
})
const groups = computed(() => {
  const map = {}
  for (const r of rows.value) (map[r.student.dahiliHocaId ?? ''] ??= []).push(r)
  return Object.entries(map)
    .map(([id, list]) => ({
      id, name: data.staffName(id) || 'Hocası atanmamış', count: list.length,
      pages: list.reduce((n, r) => n + r.stats.lifetime, 0), hatim: list.reduce((n, r) => n + r.stats.hatim, 0),
      top: [...list].sort((a, b) => b.stats.lifetime - a.stats.lifetime)[0],
    }))
    .sort((a, b) => b.pages / b.count - a.pages / a.count)
})
const pending = computed(() => rows.value.filter((r) => isChanged(r)))
const isValid = (v) => Number.isInteger(v) && v >= 0 && v <= TOTAL_PAGES
const isChanged = (r) => drafts[r.student.id] !== undefined && drafts[r.student.id] !== '' && drafts[r.student.id] !== r.stats.page

async function saveAll() {
  if (pending.value.some((r) => !isValid(drafts[r.student.id]))) return ui.toast(`Sayfa 0 ile ${TOTAL_PAGES} arasında olmalı.`, 'error')
  const list = pending.value
  const ok = await ui.run(() => Promise.all(list.map((r) => data.saveQuran(r.student.id, { page: drafts[r.student.id] }))), `${list.length} öğrencinin sayfası kaydedildi.`)
  if (ok) list.forEach((r) => delete drafts[r.student.id])
}
async function complete(r) {
  const yes = await ui.confirm({ title: 'Hatmi tamamla', message: `${fullName(r.student)} için ${r.stats.hatim + 1}. hatim kaydedilecek ve sayfa başa dönecek.`, confirmLabel: 'Tamamla' })
  if (!yes) return
  delete drafts[r.student.id]
  ui.run(() => data.saveQuran(r.student.id, { page: 0, hatim: r.stats.hatim + 1 }), 'Hatim kaydedildi.')
}
const send = ({ student, stats }) => notify(student, `${fullName(student)} Kur'an-ı Kerim takibi\nSayfa: ${stats.page} / ${TOTAL_PAGES} (${stats.juz}. cüz)\nTamamlanan hatim: ${stats.hatim}\nHatmin bitmesine kalan: ${stats.left} sayfa`)
</script>

<template>
  <PageHeader title="Kur'an takibi" text="Öğrencinin kaldığı sayfayı yazın, sonra hepsini birden kaydedin.">
    <SegmentedControl v-model="view" :options="[{ key: 'students', label: 'Öğrenciler' }, { key: 'groups', label: 'Hoca grupları' }]" label="Görünüm" />
    <button type="button" class="btn-primary" :disabled="!pending.length" @click="saveAll">{{ pending.length ? `${pending.length} değişikliği kaydet` : 'Kaydet' }}</button>
  </PageHeader>
  <StudentFilters :filter="filter">
    <select v-model="sort" class="input w-auto" aria-label="Sıralama"><option value="class">Sınıf sırası</option><option value="pages">En çok okuyan</option></select>
  </StudentFilters>

  <div class="card overflow-x-auto">
    <EmptyState v-if="!rows.length">Gösterilecek öğrenci yok.</EmptyState>
    <table v-else-if="view === 'students'" class="table">
      <thead><tr><th>Öğrenci</th><th>Sayfa</th><th class="num">Cüz</th><th class="w-1/4 min-w-32">İlerleme</th><th class="num">Hatim</th><th>Son kayıt</th><th><span class="sr-only">İşlem</span></th></tr></thead>
      <tbody>
        <tr v-for="r in rows" :key="r.student.id" :class="{ 'bg-amber-50': isChanged(r) }">
          <td><StudentName :student="r.student" /></td>
          <td><input type="number" inputmode="numeric" min="0" :max="TOTAL_PAGES" class="input w-20" :value="drafts[r.student.id] ?? r.stats.page" :aria-label="`${fullName(r.student)} sayfa`" @input="drafts[r.student.id] = $event.target.value === '' ? '' : Number($event.target.value)" /></td>
          <td class="num">{{ r.stats.juz }}</td>
          <td><div class="h-2 rounded-full bg-slate-100"><div class="h-2 rounded-full bg-emerald-600" :style="{ width: `${r.stats.percent}%` }" /></div><span class="hint tabular-nums">%{{ r.stats.percent }}, {{ r.stats.left }} sayfa kaldı</span></td>
          <td class="num">{{ r.stats.hatim }}</td>
          <td class="hint whitespace-nowrap">{{ formatDateTime(r.quran?.updatedAt) || '–' }}</td>
          <td><div class="flex justify-end">
            <button type="button" class="btn-icon" :aria-label="`${fullName(r.student)} hatmini tamamla`" title="Hatmi tamamla" @click="complete(r)"><BookCheck class="size-5" /></button>
            <button type="button" class="btn-icon" :aria-label="`${fullName(r.student)} velisine gönder`" title="Veliye gönder" @click="send(r)"><MessageCircle class="size-5" /></button>
          </div></td>
        </tr>
      </tbody>
    </table>
    <table v-else class="table">
      <thead><tr><th>Dahili hoca</th><th class="num">Öğrenci</th><th class="num">Öğrenci başına sayfa</th><th class="num">Toplam hatim</th><th>En çok okuyan</th></tr></thead>
      <tbody><tr v-for="g in groups" :key="g.id"><td class="font-medium">{{ g.name }}</td><td class="num">{{ g.count }}</td><td class="num">{{ Math.round(g.pages / g.count) }}</td><td class="num">{{ g.hatim }}</td><td>{{ fullName(g.top.student) }}</td></tr></tbody>
    </table>
  </div>
</template>
