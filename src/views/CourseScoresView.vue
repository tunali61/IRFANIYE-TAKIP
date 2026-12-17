<script setup>
import { computed, ref } from 'vue'
import { MessageCircle, Printer } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { useNotify } from '@/composables/useNotify'
import { COURSES } from '@/lib/constants'
import { COURSE_PASS } from '@/lib/leave'
import { formatDate, today, weekRange } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import PeriodNav from '@/components/PeriodNav.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import EmptyState from '@/components/EmptyState.vue'

const data = useData()
const ui = useUi()
const notify = useNotify()
const { filter, students } = useStudentFilter()
const date = ref(today())
// Takviye dersleri Cumartesi yapılır; notlar haftanın Cumartesi gününe yazılır.
const saturday = computed(() => weekRange(date.value).end)
const scoresOf = (id) => data.recordOf(id).courseScores?.[saturday.value] ?? {}
const average = (values) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null)
const studentAverage = (id) => average(Object.values(scoresOf(id)))
const courseAverage = (key) => average(students.value.map((s) => scoresOf(s.id)[key]).filter((v) => v != null))

function save(student, key, input) {
  const text = input.value.trim()
  const value = text === '' ? null : Math.min(100, Math.max(0, Math.round(Number(text))))
  if (Number.isNaN(value)) return (input.value = scoresOf(student.id)[key] ?? '')
  input.value = value ?? ''
  if (value === (scoresOf(student.id)[key] ?? null)) return
  ui.run(() => data.saveRecord(student.id, `courseScores/${saturday.value}/${key}`, value))
}
function move(e, row, col) {
  const next = { ArrowDown: [row + 1, col], Enter: [row + 1, col], ArrowUp: [row - 1, col] }[e.key]
  if (!next) return
  e.preventDefault()
  e.target.closest('table').querySelector(`[data-cell="${next.join('-')}"]`)?.select()
}
const print = () => window.print()
function send(s) {
  const scores = scoresOf(s.id)
  const lines = COURSES.filter((c) => scores[c.key] != null).map((c) => `${c.label}: ${scores[c.key]}`)
  if (!lines.length) return ui.toast('Bu öğrencinin bu hafta notu yok.', 'error')
  notify(s, `${fullName(s)} takviye dersi notları (${formatDate(saturday.value)})\n${lines.join('\n')}\nOrtalama: ${studentAverage(s.id)}`)
}
</script>

<template>
  <PageHeader title="Takviye notları" :text="`${formatDate(saturday)}, Cumartesi. ${COURSE_PASS} altındaki her not izin çıkışına 1 saat ekler.`">
    <PeriodNav v-model="date" unit="week" />
    <button type="button" class="btn-ghost" @click="print"><Printer class="size-4" />Yazdır</button>
  </PageHeader>
  <StudentFilters :filter="filter" />
  <div class="card overflow-x-auto">
    <table v-if="students.length" class="table">
      <thead><tr><th>Öğrenci</th><th v-for="c in COURSES" :key="c.key">{{ c.label }}</th><th class="num">Ortalama</th><th class="no-print"><span class="sr-only">İşlem</span></th></tr></thead>
      <tbody>
        <tr v-for="(s, row) in students" :key="s.id">
          <td><StudentName :student="s" /></td>
          <td v-for="(c, col) in COURSES" :key="c.key">
            <input inputmode="numeric" maxlength="3" class="input w-16 text-center tabular-nums" :class="{ 'border-red-300 bg-red-50 text-red-800': scoresOf(s.id)[c.key] < COURSE_PASS }" :data-cell="`${row}-${col}`" :value="scoresOf(s.id)[c.key] ?? ''" :aria-label="`${fullName(s)} ${c.label}`" @change="save(s, c.key, $event.target)" @focus="$event.target.select()" @keydown="move($event, row, col)" />
          </td>
          <td class="num font-medium">{{ studentAverage(s.id) ?? '–' }}</td>
          <td class="no-print"><button type="button" class="btn-icon" :aria-label="`${fullName(s)} notlarını velisine gönder`" @click="send(s)"><MessageCircle class="size-5" /></button></td>
        </tr>
      </tbody>
      <tfoot><tr class="bg-slate-50 font-medium"><td>Ortalama</td><td v-for="c in COURSES" :key="c.key" class="pl-8! tabular-nums">{{ courseAverage(c.key) ?? '–' }}</td><td /><td class="no-print" /></tr></tfoot>
    </table>
    <EmptyState v-else>Gösterilecek öğrenci yok.</EmptyState>
  </div>
</template>
