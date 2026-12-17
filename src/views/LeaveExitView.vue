<script setup>
import { computed, ref, watch } from 'vue'
import { MessageCircle, Printer } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { useNotify } from '@/composables/useNotify'
import { leaveReport, formatDuration, EXCUSED_QUOTA } from '@/lib/leave'
import { formatDateTime, formatShort, today, weekRange } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import PeriodNav from '@/components/PeriodNav.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import StatTile from '@/components/StatTile.vue'
import ToneBadge from '@/components/ToneBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'
import InfractionList from '@/components/InfractionList.vue'

const data = useData()
const ui = useUi()
const notify = useNotify()
const { filter, students } = useStudentFilter()
const date = ref(today())
const onlyDelayed = ref(false)
const selectedId = ref(null)
const waiverMinutes = ref(30)
const waiverNote = ref('')

const week = computed(() => weekRange(date.value))
watch(week, (w) => data.ensureAttendance(w.start), { immediate: true })

const all = computed(() => students.value.map((student) => {
  const record = data.recordOf(student.id)
  const waiver = record.waivers?.[week.value.start]
  return { student, waiver, checkout: record.checkouts?.[week.value.start], report: leaveReport({ attendance: data.attendanceOf(student.id), record, dates: week.value.dates, baseExitTime: data.settings.baseExitTime, waiver }) }
}))
const rows = computed(() => (onlyDelayed.value ? all.value.filter((r) => r.report.penaltyMinutes) : all.value))
const selected = computed(() => all.value.find((r) => r.student.id === selectedId.value))
const delayedCount = computed(() => all.value.filter((r) => r.report.penaltyMinutes).length)

function toggleCheckout(r) {
  ui.run(() => data.saveRecord(r.student.id, `checkouts/${week.value.start}`, r.checkout ? null : new Date().toISOString()))
}
function waive(value) {
  const note = waiverNote.value.trim()
  ui.run(() => data.saveRecord(selectedId.value, `waivers/${week.value.start}`, value && { ...value, note, at: new Date().toISOString() }), value ? 'Af kaydedildi.' : 'Af kaldırıldı.')
  waiverNote.value = ''
}
const print = () => window.print()
function send({ student, report }) {
  const base = data.settings.baseExitTime
  notify(student, report.penaltyMinutes
    ? `Öğrenciniz ${fullName(student)}, bu haftaki kusur ve telafileri sebebiyle hafta sonu iznine ${formatDuration(report.penaltyMinutes)} gecikmeyle, saat ${report.exitTime}'de çıkacaktır. Normal çıkış saati: ${base}.`
    : `Öğrenciniz ${fullName(student)}, hafta sonu iznine vaktinde, saat ${base}'de çıkacaktır.`)
}
</script>

<template>
  <PageHeader title="İzin çıkışı" :text="`Normal çıkış ${data.settings.baseExitTime}. İlk ${EXCUSED_QUOTA} intizam kusuru affedilir, sonrakiler 30'ar dakika ekler.`">
    <PeriodNav v-model="date" unit="week" />
    <button type="button" class="btn-ghost" @click="print"><Printer class="size-4" />Yazdır</button>
  </PageHeader>
  <div class="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
    <StatTile label="Vaktinde çıkacak" :value="all.length - delayedCount" />
    <StatTile label="Geç çıkacak" :value="delayedCount" />
    <StatTile label="Çıkış yapan" :value="all.filter((r) => r.checkout).length" />
  </div>
  <StudentFilters :filter="filter"><label class="flex items-center gap-2 text-sm"><input v-model="onlyDelayed" type="checkbox" class="size-4 accent-emerald-700" />Yalnızca geç çıkacaklar</label></StudentFilters>

  <div class="card overflow-x-auto">
    <table v-if="rows.length" class="table">
      <thead><tr><th>Öğrenci</th><th class="num">Kusur</th><th class="num">Ek süre</th><th class="num">Çıkış saati</th><th>Kapı</th><th class="no-print"><span class="sr-only">İşlem</span></th></tr></thead>
      <tbody>
        <tr v-for="r in rows" :key="r.student.id">
          <td><button type="button" class="text-left hover:underline" @click="selectedId = r.student.id"><StudentName :student="r.student" /></button></td>
          <td class="num">{{ r.report.items.length }}</td>
          <td class="num whitespace-nowrap">{{ formatDuration(r.report.penaltyMinutes) }}<span v-if="r.report.waivedMinutes" class="hint block">{{ formatDuration(r.report.waivedMinutes) }} affedildi</span></td>
          <td class="num"><ToneBadge :tone="r.report.penaltyMinutes ? 'red' : 'green'">{{ r.report.exitTime }}</ToneBadge></td>
          <td>
            <button type="button" class="rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap" :class="r.checkout ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" :aria-pressed="Boolean(r.checkout)" @click="toggleCheckout(r)">{{ r.checkout ? 'Çıktı' : 'Bekliyor' }}</button>
          </td>
          <td class="no-print"><button type="button" class="btn-icon" :aria-label="`${fullName(r.student)} çıkış saatini velisine gönder`" @click="send(r)"><MessageCircle class="size-5" /></button></td>
        </tr>
      </tbody>
    </table>
    <EmptyState v-else>Gösterilecek öğrenci yok.</EmptyState>
  </div>

  <AppModal v-if="selected" :title="`${fullName(selected.student)}, ${formatShort(week.start)} – ${formatShort(week.end)}`" wide @close="selectedId = null">
    <InfractionList :report="selected.report" />
    <section v-if="selected.report.rawMinutes" class="mt-5 rounded-lg bg-slate-50 p-4">
      <h3 class="text-sm font-medium">Telafi affı</h3>
      <div v-if="selected.waiver" class="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p>{{ selected.waiver.full ? 'Tamamı affedildi' : `${formatDuration(selected.waiver.minutes)} affedildi` }}<span class="hint block">{{ [selected.waiver.note, formatDateTime(selected.waiver.at)].filter(Boolean).join(', ') }}</span></p>
        <button type="button" class="btn-ghost" @click="waive(null)">Affı kaldır</button>
      </div>
      <div v-else class="mt-2 flex flex-wrap items-end gap-2">
        <label><span class="label">Dakika</span><input v-model.number="waiverMinutes" type="number" min="1" step="5" class="input w-24" /></label>
        <label class="min-w-40 flex-1"><span class="label">Not (veli görür)</span><input v-model="waiverNote" class="input" /></label>
        <button type="button" class="btn-ghost" :disabled="!(waiverMinutes > 0)" @click="waive({ minutes: waiverMinutes })">Kısmen affet</button>
        <button type="button" class="btn-primary" @click="waive({ full: true })">Tamamını affet</button>
      </div>
    </section>
  </AppModal>
</template>
