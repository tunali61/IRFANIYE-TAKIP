<script setup>
import { computed } from 'vue'
import { useData } from '@/stores/data'
import { useSession } from '@/stores/session'
import { PRAYERS } from '@/lib/constants'
import { dayName, formatDate, formatDateTime, today, weekRange } from '@/lib/dates'
import { prayerReport } from '@/lib/attendance'
import { leaveReport, formatDuration } from '@/lib/leave'
import PageHeader from '@/components/PageHeader.vue'
import StatTile from '@/components/StatTile.vue'
import StudentName from '@/components/StudentName.vue'
import EmptyState from '@/components/EmptyState.vue'
import ToneBadge from '@/components/ToneBadge.vue'

const data = useData()
const session = useSession()
const date = today()
const week = weekRange(date)

const slots = computed(() => [...PRAYERS, { key: 'yatak', label: 'Yatak' }, { key: 'okul', label: 'Okul dönüşü' }].map((p) => {
  const taken = data.taken[date]?.[p.key]
  const absent = data.students.filter((s) => ['YOK', 'GELMEDI'].includes(data.attendanceOf(s.id)[date]?.[p.key]?.status)).length
  return { ...p, taken, absent }
}))
const rate = computed(() => {
  const sum = data.students.reduce((acc, s) => {
    const r = prayerReport(data.attendanceOf(s.id), data.taken, week.dates)
    return { a: acc.a + r.attended, t: acc.t + r.total }
  }, { a: 0, t: 0 })
  return sum.t ? `%${Math.round((sum.a / sum.t) * 100)}` : '–'
})
const delayed = computed(() => data.students
  .map((student) => ({ student, report: leaveReport({ attendance: data.attendanceOf(student.id), record: data.recordOf(student.id), dates: week.dates, baseExitTime: data.settings.baseExitTime, waiver: data.recordOf(student.id).waivers?.[week.start] }) }))
  .filter((r) => r.report.penaltyMinutes > 0)
  .sort((a, b) => b.report.penaltyMinutes - a.report.penaltyMinutes))
const duty = computed(() => data.dutyOf(date))
</script>

<template>
  <PageHeader :title="`${formatDate(date)}, ${dayName(date)}`" :text="`Hoş geldiniz, ${session.user.name}`" />

  <div v-if="!data.allStudents.length && session.isAdmin" class="card mb-5 p-5 text-sm">
    <p class="font-medium text-slate-900">Sistem boş, kuruluma buradan başlayın</p>
    <ol class="mt-2 list-decimal space-y-1 pl-5 text-slate-600">
      <li><RouterLink to="/personel" class="text-emerald-700 underline">Personeli ekleyin</RouterLink> ve yetkilerini seçin.</li>
      <li><RouterLink to="/ogrenciler" class="text-emerald-700 underline">Öğrencileri ekleyin</RouterLink> veya Excel'den yapıştırın.</li>
      <li><RouterLink to="/veliler" class="text-emerald-700 underline">Velileri ekleyip</RouterLink> öğrencilerine bağlayın.</li>
    </ol>
  </div>

  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <StatTile label="Öğrenci" :value="data.students.length" :note="`${data.classes.length} sınıf`" />
    <StatTile label="Haftalık namaz devamı" :value="rate" />
    <StatTile label="Bugün alınan yoklama" :value="`${slots.slice(0, 5).filter((s) => s.taken).length} / 5 vakit`" />
    <StatTile label="İzne geç çıkacak" :value="delayed.length" note="Bu haftaki kusurlara göre" />
  </div>

  <div class="mt-5 grid gap-5 lg:grid-cols-2">
    <section class="card">
      <h2 class="border-b border-slate-200 px-4 py-3 font-medium">Bugünün yoklamaları</h2>
      <ul class="divide-y divide-slate-100">
        <li v-for="s in slots" :key="s.key" class="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
          <span class="font-medium">{{ s.label }}</span>
          <span v-if="s.taken" class="flex items-center gap-3 text-right">
            <span class="hint">{{ s.taken.by }}, {{ formatDateTime(s.taken.at) }}</span>
            <ToneBadge :tone="s.absent ? 'red' : 'green'">{{ s.absent ? `${s.absent} yok` : 'Tam' }}</ToneBadge>
          </span>
          <RouterLink v-else-if="session.can('yoklama')" :to="{ path: '/yoklama', query: { slot: s.key } }" class="font-medium text-emerald-700 hover:underline">Yoklama al</RouterLink>
          <span v-else class="hint">Alınmadı</span>
        </li>
      </ul>
    </section>
    <div class="space-y-5">
      <section class="card">
        <h2 class="border-b border-slate-200 px-4 py-3 font-medium">İzne geç çıkacaklar</h2>
        <ul v-if="delayed.length" class="max-h-72 divide-y divide-slate-100 overflow-y-auto">
          <li v-for="r in delayed" :key="r.student.id" class="flex items-center justify-between gap-3 px-4 py-2">
            <StudentName :student="r.student" />
            <span class="text-right text-sm"><strong class="font-semibold tabular-nums">{{ r.report.exitTime }}</strong><span class="hint block">+{{ formatDuration(r.report.penaltyMinutes) }}</span></span>
          </li>
        </ul>
        <EmptyState v-else>Bu hafta geç çıkacak öğrenci yok.</EmptyState>
      </section>
      <section class="card p-4 text-sm">
        <h2 class="font-medium">Günün görevlileri</h2>
        <p v-if="duty" class="mt-1 text-slate-600">Yemekçi: {{ duty.cooks?.join(', ') || '–' }}<br />Müezzin: {{ duty.muezzin || '–' }}</p>
        <p v-else class="mt-1 text-slate-500">Bugün için atama yapılmadı.</p>
      </section>
    </div>
  </div>
</template>
