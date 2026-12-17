<script setup>
import { computed, ref, watch } from 'vue'
import { MessageCircle, Printer } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { useNotify } from '@/composables/useNotify'
import { PRAYERS, STATUS } from '@/lib/constants'
import { prayerReport } from '@/lib/attendance'
import { formatShort, monthRange, today, weekRange } from '@/lib/dates'
import { fullName } from '@/lib/students'
import { scoreTone } from '@/lib/exams'
import PageHeader from '@/components/PageHeader.vue'
import PeriodNav from '@/components/PeriodNav.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import StatTile from '@/components/StatTile.vue'
import ToneBadge from '@/components/ToneBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'
import PrayerGrid from '@/components/PrayerGrid.vue'

const data = useData()
const notify = useNotify()
const { filter, students } = useStudentFilter()
const unit = ref('week')
const date = ref(today())
const onlyAbsent = ref(false)
const selected = ref(null)

const range = computed(() => (unit.value === 'week' ? weekRange(date.value) : monthRange(date.value.slice(0, 7))))
watch(range, (r) => data.ensureAttendance(r.start), { immediate: true })

const all = computed(() => students.value.map((student) => ({ student, report: prayerReport(data.attendanceOf(student.id), data.taken, range.value.dates) })))
const rows = computed(() => (onlyAbsent.value ? all.value.filter((r) => r.report.counts.YOK) : all.value))
const summary = computed(() => [{ key: null, label: 'Genel' }, ...PRAYERS].map((p) => {
  const sum = all.value.reduce((acc, { report }) => {
    const part = p.key ? report.byPrayer[p.key] : report
    return { a: acc.a + part.attended, t: acc.t + part.total }
  }, { a: 0, t: 0 })
  return { label: p.label, value: sum.t ? `%${Math.round((sum.a / sum.t) * 100)}` : '–' }
}))
const COLS = ['VAR', 'GEC', 'TAKKESIZ', 'GEC_TAKKESIZ', 'YOK', 'IZINLI', 'OKULDA']
const print = () => window.print()
function send({ student, report }) {
  const label = unit.value === 'week' ? 'Haftalık' : 'Aylık'
  const lines = COLS.filter((c) => report.counts[c]).map((c) => `${STATUS[c].label}: ${report.counts[c]}`)
  notify(student, `${fullName(student)} için ${label.toLocaleLowerCase('tr')} namaz raporu (${formatShort(range.value.start)} – ${formatShort(range.value.end)})\nDevam oranı: ${report.rate == null ? '–' : '%' + report.rate}\n${lines.join('\n')}`)
}
</script>

<template>
  <PageHeader title="Namaz raporu" text="Yoklaması alınmayan vakitler, izinli ve okulda geçen vakitler orana girmez.">
    <SegmentedControl v-model="unit" :options="[{ key: 'week', label: 'Haftalık' }, { key: 'month', label: 'Aylık' }]" label="Dönem" />
    <PeriodNav v-model="date" :unit="unit" />
    <button type="button" class="btn-ghost" @click="print"><Printer class="size-4" />Yazdır</button>
  </PageHeader>

  <div class="mb-5 grid grid-cols-3 gap-3 lg:grid-cols-6"><StatTile v-for="s in summary" :key="s.label" v-bind="s" /></div>
  <StudentFilters :filter="filter">
    <label class="flex items-center gap-2 text-sm"><input v-model="onlyAbsent" type="checkbox" class="size-4 accent-emerald-700" />Yalnızca "Yok" yazılanlar</label>
  </StudentFilters>

  <div class="card overflow-x-auto">
    <table v-if="rows.length" class="table">
      <thead><tr><th>Öğrenci</th><th class="num">Devam</th><th v-for="c in COLS" :key="c" class="num">{{ STATUS[c].label }}</th><th class="no-print"><span class="sr-only">İşlem</span></th></tr></thead>
      <tbody>
        <tr v-for="r in rows" :key="r.student.id">
          <td><button type="button" class="text-left hover:underline" @click="selected = r"><StudentName :student="r.student" /></button></td>
          <td class="num"><ToneBadge :tone="r.report.rate == null ? 'slate' : scoreTone(r.report.rate)">{{ r.report.rate == null ? '–' : `%${r.report.rate}` }}</ToneBadge></td>
          <td v-for="c in COLS" :key="c" class="num" :class="{ 'text-slate-300': !r.report.counts[c] }">{{ r.report.counts[c] }}</td>
          <td class="no-print"><button type="button" class="btn-icon" :aria-label="`${fullName(r.student)} raporunu velisine gönder`" @click="send(r)"><MessageCircle class="size-5" /></button></td>
        </tr>
      </tbody>
    </table>
    <EmptyState v-else>Gösterilecek kayıt yok.</EmptyState>
  </div>

  <AppModal v-if="selected" :title="fullName(selected.student)" wide @close="selected = null">
    <PrayerGrid :report="selected.report" :dates="range.dates" />
  </AppModal>
</template>
