<script setup>
import { computed, ref } from 'vue'
import { MessageCircle, Trash2 } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { useNotify } from '@/composables/useNotify'
import { evaluateReturn, expectedReturnTime, formatDuration, monthlyReturns, RETURN_STATUS } from '@/lib/leave'
import { dayOfWeek, addDays, dayName, formatDate, monthLabel, nowTime, today } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import PeriodNav from '@/components/PeriodNav.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import ToneBadge from '@/components/ToneBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'

const data = useData()
const ui = useUi()
const notify = useNotify()
const { filter, students } = useStudentFilter()
const unit = ref('day')
// Hafta içi açılırsa son dönüş günü olan Pazar gösterilir; Pazartesi 5-6. sınıfların dönüş günüdür.
const date = ref(dayOfWeek(today()) <= 1 ? today() : addDays(today(), -dayOfWeek(today())))
const statusFilter = ref('')
const excuseFor = ref(null)

const EXCUSES = [
  { type: 'Yarın sabah gelecek', minutes: 0 }, { type: '30 dk izinli', minutes: 30 }, { type: '1 saat izinli', minutes: 60 },
  { type: '1,5 saat izinli', minutes: 90 }, { type: '2 saat izinli', minutes: 120 }, { type: 'Raporlu', minutes: 0 },
]

const rows = computed(() => students.value
  .map((student) => {
    const rec = data.recordOf(student.id).leaveReturns?.[date.value]
    return { student, rec, status: rec?.status ?? 'GELMEDI', expected: rec?.expectedTime ?? expectedReturnTime(student, date.value, data.settings) }
  })
  .filter((r) => !statusFilter.value || r.status === statusFilter.value))
const months = computed(() => students.value.map((student) => ({ student, ...monthlyReturns(data.recordOf(student.id), date.value.slice(0, 7)) })))

function save({ student, rec }, changes) {
  const merged = { arrivalTime: null, excuse: null, ...rec, ...changes }
  const expectedTime = expectedReturnTime(student, date.value, data.settings)
  const result = evaluateReturn({ student, date: date.value, expectedTime, ...merged })
  return ui.run(() => data.saveRecord(student.id, `leaveReturns/${date.value}`, { ...merged, expectedTime, ...result }))
}
async function applyExcuse(excuse) {
  if (await save(excuseFor.value, { excuse })) excuseFor.value = null
}
const clear = ({ student }) => ui.run(() => data.saveRecord(student.id, `leaveReturns/${date.value}`, null), 'Kayıt silindi.')
const detail = ({ rec, status }) => {
  if (status === 'GEC') return `${rec.lateMinutes} dk geç, +${formatDuration(rec.penaltyMinutes)} telafi`
  if (status === 'IZINLI') return rec.excuse?.type
  return rec?.earlyMinutes ? `${formatDuration(rec.earlyMinutes)} erken` : ''
}
function send(r) {
  const head = `Öğrenciniz ${fullName(r.student)}, ${formatDate(date.value)} (${dayName(date.value)}) izin dönüşü`
  const text = {
    GELMEDI: `beklenen saat ${r.expected}. Henüz giriş yapmadı. Durumu hakkında bilgi vermenizi rica ederiz.`,
    GEC: `giriş saati ${r.rec?.arrivalTime}, beklenen ${r.expected}. ${r.rec?.lateMinutes} dakika geç kaldığı için bir sonraki iznine ${formatDuration(r.rec?.penaltyMinutes)} telafi eklendi.`,
    IZINLI: `izinli olarak kaydedildi (${r.rec?.excuse?.type}).`,
  }[r.status] ?? `saat ${r.rec?.arrivalTime}'de vaktinde giriş yaptı.`
  notify(r.student, `${head}: ${text}`)
}
</script>

<template>
  <PageHeader title="İzin dönüşü" :text="`Pazar ${data.settings.expectedSundayTime}; 5 ve 6. sınıflar Pazartesi ${data.settings.expectedMondayTime}. Geç kalınan her dakika 3 dakika telafi ekler.`">
    <SegmentedControl v-model="unit" :options="[{ key: 'day', label: 'Günlük' }, { key: 'month', label: 'Aylık' }]" label="Dönem" />
    <PeriodNav v-model="date" :unit="unit" />
  </PageHeader>
  <StudentFilters :filter="filter">
    <select v-if="unit === 'day'" v-model="statusFilter" class="input w-auto" aria-label="Durum"><option value="">Tüm durumlar</option><option v-for="(s, k) in RETURN_STATUS" :key="k" :value="k">{{ s.label }}</option></select>
  </StudentFilters>

  <div class="card overflow-x-auto">
    <EmptyState v-if="!(unit === 'day' ? rows : months).length">Gösterilecek öğrenci yok.</EmptyState>
    <table v-else-if="unit === 'day'" class="table">
      <thead><tr><th>Öğrenci</th><th>Beklenen</th><th>Geliş</th><th>Durum</th><th><span class="sr-only">İşlem</span></th></tr></thead>
      <tbody>
        <tr v-for="r in rows" :key="r.student.id">
          <td><StudentName :student="r.student" /></td>
          <td class="tabular-nums">{{ r.expected }}</td>
          <td>
            <div class="flex items-center gap-2">
              <input type="time" class="input w-28" :value="r.rec?.arrivalTime ?? ''" :aria-label="`${fullName(r.student)} geliş saati`" @change="$event.target.value && save(r, { arrivalTime: $event.target.value })" />
              <button v-if="!r.rec?.arrivalTime && date === today()" type="button" class="btn-primary py-1.5" @click="save(r, { arrivalTime: nowTime() })">Şimdi geldi</button>
            </div>
          </td>
          <td><ToneBadge :tone="RETURN_STATUS[r.status].tone">{{ RETURN_STATUS[r.status].label }}</ToneBadge><span class="hint block">{{ detail(r) }}</span></td>
          <td>
            <div class="flex justify-end">
              <button type="button" class="btn-ghost py-1.5" @click="excuseFor = r">İzinli</button>
              <button type="button" class="btn-icon" :aria-label="`${fullName(r.student)} velisine mesaj`" @click="send(r)"><MessageCircle class="size-5" /></button>
              <button type="button" class="btn-icon" :class="{ invisible: !r.rec }" aria-label="Kaydı sil" @click="clear(r)"><Trash2 class="size-4" /></button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
    <table v-else class="table">
      <caption class="sr-only">{{ monthLabel(date.slice(0, 7)) }} izin dönüşleri</caption>
      <thead><tr><th>Öğrenci</th><th class="num">Dönüş</th><th class="num">Vaktinde</th><th class="num">İzinli</th><th class="num">Geç</th><th class="num">Toplam gecikme</th><th class="num">Telafi</th></tr></thead>
      <tbody>
        <tr v-for="m in months" :key="m.student.id">
          <td><StudentName :student="m.student" /></td><td class="num">{{ m.rows.length }}</td><td class="num">{{ m.onTime }}</td><td class="num">{{ m.excused }}</td><td class="num">{{ m.late }}</td>
          <td class="num">{{ formatDuration(m.lateMinutes) }}</td><td class="num">{{ formatDuration(m.penaltyMinutes) }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <AppModal v-if="excuseFor" :title="`${fullName(excuseFor.student)} için izin`" @close="excuseFor = null">
    <p class="mb-3 text-sm text-slate-600">İzinli öğrenciye telafi ve puan yazılmaz. Süreli izinde yalnızca süreyi aşan kısım geç sayılır.</p>
    <div class="grid grid-cols-2 gap-2"><button v-for="e in EXCUSES" :key="e.type" type="button" class="btn-ghost" @click="applyExcuse(e)">{{ e.type }}</button></div>
    <button v-if="excuseFor.rec?.excuse" type="button" class="btn mt-3 w-full text-red-700 hover:bg-red-50" @click="applyExcuse(null)">İzni kaldır</button>
  </AppModal>
</template>
