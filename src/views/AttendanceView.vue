<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { MessageCircle } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { useNotify } from '@/composables/useNotify'
import { ATTENDANCE_TYPES, PRAYERS, STATUS, slotLabel } from '@/lib/constants'
import { isStatusActive, nextPrayerStatus } from '@/lib/attendance'
import { dayName, formatDate, formatDateTime, today } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import PeriodNav from '@/components/PeriodNav.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import EmptyState from '@/components/EmptyState.vue'

const data = useData()
const ui = useUi()
const notify = useNotify()
const route = useRoute()
const { filter, students } = useStudentFilter()

const date = ref(today())
watch(date, data.ensureAttendance)
const hour = new Date().getHours()
const currentPrayer = hour < 11 ? 'sabah' : hour < 15 ? 'ogle' : hour < 18 ? 'ikindi' : hour < 21 ? 'aksam' : 'yatsi'
const slot = ref(slotLabel(route.query.slot) !== route.query.slot ? route.query.slot : currentPrayer)
const slots = [...PRAYERS, { key: 'yatak', label: 'Yatak' }, { key: 'okul', label: 'Okul dönüşü' }]

const type = computed(() => ATTENDANCE_TYPES[slot.value] ?? ATTENDANCE_TYPES.namaz)
const isPrayer = computed(() => type.value === ATTENDANCE_TYPES.namaz)
const taken = computed(() => data.taken[date.value]?.[slot.value])
const recorded = (s) => data.attendanceOf(s.id)[date.value]?.[slot.value]?.status
const statusOf = (s) => recorded(s) ?? type.value.fallback
const missing = computed(() => students.value.filter((s) => !recorded(s)))
const counts = computed(() => {
  const c = {}
  for (const s of students.value) if (recorded(s)) c[recorded(s)] = (c[recorded(s)] ?? 0) + 1
  return Object.entries(c)
})

const ACTIVE = { green: 'bg-emerald-600 text-white', red: 'bg-red-600 text-white', amber: 'bg-amber-400 text-amber-950', purple: 'bg-purple-600 text-white', teal: 'bg-teal-600 text-white', sky: 'bg-sky-600 text-white' }

function press(student, code) {
  const next = isPrayer.value ? nextPrayerStatus(statusOf(student), code) : code
  ui.run(() => data.saveAttendance(date.value, slot.value, { [student.id]: next }))
}
function complete() {
  const rows = Object.fromEntries(missing.value.map((s) => [s.id, type.value.fallback]))
  ui.run(() => data.saveAttendance(date.value, slot.value, rows), `${slotLabel(slot.value)} yoklaması tamamlandı.`)
}
function message(s) {
  const st = recorded(s)
  const what = isPrayer.value ? `${slotLabel(slot.value)} namazı` : slot.value === 'yatak' ? 'Yatak düzeni kontrolü' : 'Okul dönüşü'
  notify(s, `Öğrenciniz ${fullName(s)}\n${formatDate(date.value)}, ${dayName(date.value)}\n${what}: ${STATUS[st].label}`)
}
</script>

<template>
  <PageHeader title="Yoklama" :text="taken ? `${slotLabel(slot)} yoklamasını son kaydeden: ${taken.by}, ${formatDateTime(taken.at)}` : `${slotLabel(slot)} yoklaması henüz alınmadı`">
    <PeriodNav v-model="date" />
  </PageHeader>

  <SegmentedControl v-model="slot" :options="slots" label="Yoklama türü" class="mb-4" />
  <StudentFilters :filter="filter" />

  <div class="card">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
      <p class="text-sm text-slate-600">
        <template v-if="counts.length"><span v-for="[code, n] in counts" :key="code" class="mr-3 whitespace-nowrap">{{ STATUS[code].label }} <strong class="font-semibold text-slate-900 tabular-nums">{{ n }}</strong></span></template>
        <span v-if="missing.length">İşaretlenmedi <strong class="font-semibold text-slate-900 tabular-nums">{{ missing.length }}</strong></span>
      </p>
      <button type="button" class="btn-primary" :disabled="!missing.length" @click="complete">Kalanları "{{ STATUS[type.fallback].label }}" kaydet</button>
    </div>
    <ul v-if="students.length" class="divide-y divide-slate-100">
      <li v-for="s in students" :key="s.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <StudentName :student="s" class="w-40 flex-1 sm:w-52 sm:flex-none" />
        <div class="order-3 grid w-full grid-cols-3 gap-1 sm:order-2 sm:flex sm:w-auto sm:flex-1" role="group" :aria-label="fullName(s)">
          <button v-for="code in type.codes" :key="code" type="button" :aria-pressed="Boolean(recorded(s)) && isStatusActive(recorded(s), code)" class="rounded-lg px-3 py-2 text-sm font-medium transition-colors" :class="recorded(s) && isStatusActive(recorded(s), code) ? ACTIVE[STATUS[code].tone] : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" @click="press(s, code)">
            {{ STATUS[code].label }}
          </button>
        </div>
        <button type="button" class="btn-icon order-2 sm:order-3" :class="{ invisible: !recorded(s) }" :aria-label="`${fullName(s)} velisine WhatsApp mesajı`" @click="message(s)"><MessageCircle class="size-5" /></button>
      </li>
    </ul>
    <EmptyState v-else>Bu filtreye uyan öğrenci yok.</EmptyState>
  </div>
</template>
