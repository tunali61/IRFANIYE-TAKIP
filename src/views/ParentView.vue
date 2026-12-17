<script setup>
import { computed, ref, watch } from 'vue'
import { KeyRound, LogOut, Printer } from '@lucide/vue'
import { useData } from '@/stores/data'
import PasswordModal from '@/components/PasswordModal.vue'
import { useSession } from '@/stores/session'
import { COURSES, STATUS } from '@/lib/constants'
import { prayerReport } from '@/lib/attendance'
import { competitionScore } from '@/lib/score'
import { computeExam, computeTest, scoreTone } from '@/lib/exams'
import { formatDuration, leaveReport, RETURN_STATUS } from '@/lib/leave'
import { quranStats, TOTAL_PAGES } from '@/lib/quran'
import { formatDate, formatShort, monthRange, today, weekRange } from '@/lib/dates'
import { fullName } from '@/lib/students'
import SegmentedControl from '@/components/SegmentedControl.vue'
import PeriodNav from '@/components/PeriodNav.vue'
import PrayerGrid from '@/components/PrayerGrid.vue'
import InfractionList from '@/components/InfractionList.vue'
import ReviewCard from '@/components/ReviewCard.vue'
import StatTile from '@/components/StatTile.vue'
import ToneBadge from '@/components/ToneBadge.vue'

const data = useData()
const session = useSession()
const passwordOpen = ref(false)
const selectedId = ref(null)
const unit = ref('week')
const date = ref(today())

const student = computed(() => data.students.find((s) => s.id === selectedId.value) ?? data.students[0])
const record = computed(() => data.recordOf(student.value?.id))
const attendance = computed(() => data.attendanceOf(student.value?.id))
const range = computed(() => (unit.value === 'week' ? weekRange(date.value) : monthRange(date.value.slice(0, 7))))
watch(range, (r) => data.ready && data.ensureAttendance(r.start))

const prayers = computed(() => prayerReport(attendance.value, data.taken, range.value.dates))
const week = weekRange(today())
const leave = computed(() => leaveReport({ attendance: attendance.value, record: record.value, dates: week.dates, baseExitTime: data.settings.baseExitTime, waiver: record.value.waivers?.[week.start] }))
const points = computed(() => competitionScore({ attendance: attendance.value, record: record.value, taken: data.taken, tests: data.testMap, dates: week.dates }))
const quran = computed(() => quranStats(record.value.quran))
const latest = (map) => Object.entries(map ?? {}).sort(([a], [b]) => b.localeCompare(a))
const days = computed(() => range.value.dates.filter((d) => attendance.value[d]?.yatak || attendance.value[d]?.okul))
const returns = computed(() => latest(record.value.leaveReturns).slice(0, 6))
const courses = computed(() => latest(record.value.courseScores).slice(0, 6))
const tests = computed(() => data.tests.filter((t) => record.value.tests?.[t.id]).map((t) => ({ ...t, r: computeTest(t, record.value.tests[t.id]) })))
const exams = computed(() => data.exams.filter((e) => record.value.exams?.[e.id]).map((e) => ({ ...e, r: computeExam(e, record.value.exams[e.id]) })))
const reviews = computed(() => Object.values(record.value.reviews ?? {}).sort((a, b) => b.date.localeCompare(a.date)))
const bonuses = computed(() => Object.values(record.value.bonus ?? {}).sort((a, b) => b.date.localeCompare(a.date)))
const print = () => window.print()
</script>

<template>
  <header class="no-print bg-emerald-950 text-white">
    <div class="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3"><img :src="data.settings.logoUrl" alt="" class="size-9 rounded-lg object-cover" /><p class="min-w-0 flex-1 truncate font-semibold">{{ data.settings.institutionName }}</p><span class="hidden text-sm text-emerald-100 sm:block">{{ session.user?.name }}</span><button type="button" class="rounded-lg p-2 hover:bg-emerald-900" aria-label="Şifre değiştir" title="Şifre değiştir" @click="passwordOpen = true"><KeyRound class="size-4" /></button>
        <button type="button" class="rounded-lg p-2 hover:bg-emerald-900" aria-label="Çıkış yap" @click="session.signOut()"><LogOut class="size-4" /></button></div>
  </header>
  <PasswordModal v-if="passwordOpen" @close="passwordOpen = false" />
  <main class="mx-auto max-w-4xl space-y-5 p-4 sm:py-6">
    <p v-if="data.error" class="rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">{{ data.error }}</p>
    <p v-else-if="!data.ready" class="py-20 text-center text-sm text-slate-500" role="status">Bilgiler yükleniyor…</p>
    <p v-else-if="!student" class="card p-6 text-center text-sm text-slate-600">Hesabınıza bağlı öğrenci yok. Lütfen kurumla görüşün.</p>
    <template v-else>
      <SegmentedControl v-if="data.students.length > 1" class="no-print" :model-value="student.id" :options="data.students.map((s) => ({ key: s.id, label: s.firstName }))" label="Öğrenci" @update:model-value="selectedId = $event" />
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div><h1 class="text-2xl font-semibold text-slate-900">{{ fullName(student) }}</h1><p class="text-sm text-slate-600">{{ [student.className, student.studentNo && `No ${student.studentNo}`, student.yatakhane, data.staffName(student.etutHocaId) && `Etüt hocası ${data.staffName(student.etutHocaId)}`].filter(Boolean).join(', ') }}</p></div>
        <button type="button" class="btn-ghost no-print" @click="print"><Printer class="size-4" />Yazdır</button>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Namaz devamı" :value="prayers.rate == null ? '–' : `%${prayers.rate}`" :note="unit === 'week' ? 'Seçili hafta' : 'Seçili ay'" /><StatTile label="Bu hafta izin çıkışı" :value="leave.exitTime" :note="leave.penaltyMinutes ? `+${formatDuration(leave.penaltyMinutes)}` : 'Vaktinde'" />
        <StatTile label="Kur'an sayfası" :value="quran.page" :note="`${quran.juz}. cüz, ${quran.hatim} hatim`" /><StatTile label="Bu haftaki puanı" :value="points.total" />
      </div>

      <section class="card p-4 sm:p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 class="font-medium">Yoklama</h2><div class="no-print flex flex-wrap items-center gap-2"><SegmentedControl v-model="unit" :options="[{ key: 'week', label: 'Haftalık' }, { key: 'month', label: 'Aylık' }]" label="Dönem" /><PeriodNav v-model="date" :unit="unit" /></div></div>
        <PrayerGrid :report="prayers" :dates="range.dates" />
        <ul v-if="days.length" class="mt-4 space-y-1 border-t border-slate-200 pt-4 text-sm"><li v-for="d in days" :key="d" class="flex flex-wrap items-center gap-x-4 gap-y-1"><span class="w-14 tabular-nums">{{ formatShort(d) }}</span><span v-if="attendance[d].yatak">Yatak <ToneBadge :tone="STATUS[attendance[d].yatak.status].tone">{{ STATUS[attendance[d].yatak.status].label }}</ToneBadge></span><span v-if="attendance[d].okul">Okul dönüşü <ToneBadge :tone="STATUS[attendance[d].okul.status].tone">{{ STATUS[attendance[d].okul.status].label }}</ToneBadge></span></li></ul>
      </section>

      <div class="grid items-start gap-5 sm:grid-cols-2">
        <section class="card p-4 sm:p-5"><h2 class="mb-2 font-medium">Bu haftaki izin çıkışı: {{ leave.exitTime }}</h2><p v-if="leave.waivedMinutes" class="mb-2 text-sm text-emerald-800">{{ formatDuration(leave.waivedMinutes) }} affedildi. {{ record.waivers?.[week.start]?.note }}</p><InfractionList :report="leave" /></section>
        <section class="card p-4 sm:p-5"><h2 class="mb-2 font-medium">İzin dönüşleri</h2><ul v-if="returns.length" class="divide-y divide-slate-100 text-sm"><li v-for="[d, r] in returns" :key="d" class="flex items-center justify-between py-2"><span>{{ formatDate(d) }}<span class="hint block">{{ r.arrivalTime ? `Geliş ${r.arrivalTime}` : r.excuse?.type }}</span></span><ToneBadge :tone="RETURN_STATUS[r.status].tone">{{ r.lateMinutes ? `${r.lateMinutes} dk geç` : RETURN_STATUS[r.status].label }}</ToneBadge></li></ul><p v-else class="text-sm text-slate-500">Kayıt yok.</p></section>
        <section class="card p-4 sm:p-5"><h2 class="mb-3 font-medium">Kur'an-ı Kerim</h2><div class="h-2 rounded-full bg-slate-100"><div class="h-2 rounded-full bg-emerald-600" :style="{ width: `${quran.percent}%` }" /></div><p class="mt-2 text-sm text-slate-600">{{ quran.page }} / {{ TOTAL_PAGES }} sayfa, hatmin bitmesine {{ quran.left }} sayfa kaldı.</p></section>
        <section class="card p-4 sm:p-5"><h2 class="mb-2 font-medium">Bu haftaki puanı</h2><dl class="grid grid-cols-2 gap-x-6 gap-y-1 text-sm"><template v-for="[k, l] in [['prayer', 'Namaz'], ['bed', 'Yatak'], ['school', 'Okul dönüşü'], ['leave', 'İzin dönüşü'], ['academic', 'Akademi'], ['bonus', 'Takdir']]" :key="k"><dt class="text-slate-600">{{ l }}</dt><dd class="num">{{ points[k] }}</dd></template></dl><ul v-if="bonuses.length" class="mt-3 border-t border-slate-200 pt-2 text-sm"><li v-for="(b, i) in bonuses.slice(0, 5)" :key="i">{{ b.points }} puan: {{ b.reason }} <span class="hint">{{ formatShort(b.date) }}</span></li></ul></section>
      </div>

      <section v-if="courses.length" class="card overflow-x-auto"><h2 class="px-4 pt-4 font-medium sm:px-5">Takviye notları</h2><table class="table"><thead><tr><th>Tarih</th><th v-for="c in COURSES" :key="c.key" class="num">{{ c.label }}</th></tr></thead><tbody><tr v-for="[d, r] in courses" :key="d"><td class="whitespace-nowrap">{{ formatDate(d) }}</td><td v-for="c in COURSES" :key="c.key" class="num"><ToneBadge v-if="r[c.key] != null" :tone="scoreTone(r[c.key])">{{ r[c.key] }}</ToneBadge><template v-else>–</template></td></tr></tbody></table></section>
      <section v-if="tests.length" class="card overflow-x-auto"><h2 class="px-4 pt-4 font-medium sm:px-5">Testler</h2><table class="table"><thead><tr><th>Test</th><th class="num">Doğru</th><th class="num">Yanlış</th><th class="num">Net</th><th class="num">Not</th></tr></thead><tbody><tr v-for="t in tests" :key="t.id"><td>{{ t.title }}<span class="hint block">{{ t.subject }}, {{ formatDate(t.date) }}</span></td><td class="num">{{ t.r.correct }}</td><td class="num">{{ t.r.wrong }}</td><td class="num">{{ t.r.net }}</td><td class="num"><ToneBadge :tone="scoreTone(t.r.score)">{{ t.r.score }}</ToneBadge></td></tr></tbody></table></section>
      <section v-for="e in exams" :key="e.id" class="card overflow-x-auto"><h2 class="px-4 pt-4 font-medium sm:px-5">{{ e.title }}: {{ e.r.score.toFixed(2) }} puan</h2><p class="hint px-4 sm:px-5">{{ formatDate(e.date) }}, toplam {{ e.r.net }} net</p><table class="table"><thead><tr><th>Ders</th><th class="num">Doğru</th><th class="num">Yanlış</th><th class="num">Boş</th><th class="num">Net</th></tr></thead><tbody><tr v-for="s in e.subjects" :key="s.id"><td>{{ s.name }}</td><td class="num">{{ e.r.subjects[s.id].correct }}</td><td class="num">{{ e.r.subjects[s.id].wrong }}</td><td class="num">{{ e.r.subjects[s.id].empty }}</td><td class="num">{{ e.r.subjects[s.id].net }}</td></tr></tbody></table></section>
      <section v-if="reviews.length" class="card p-4 sm:p-5"><h2 class="mb-3 font-medium">Hoca değerlendirmeleri</h2><ul class="space-y-4"><li v-for="(r, i) in reviews" :key="i"><ReviewCard :review="r" /></li></ul></section>
    </template>
  </main>
</template>
