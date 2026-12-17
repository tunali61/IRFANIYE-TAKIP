<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Maximize, Pause, Play, X } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useLeaderboard } from '@/composables/useLeaderboard'
import { formatDuration, leaveReport } from '@/lib/leave'
import { quranStats } from '@/lib/quran'
import { dayName, formatDate, today, weekRange } from '@/lib/dates'
import { fullName } from '@/lib/students'

const SLIDE_SECONDS = 10
const data = useData()
const now = ref(new Date())
const index = ref(0)
const elapsed = ref(0)
const paused = ref(false)
// Pano günlerce açık kalır; tarih her saniye güncellenen saatten türetilir.
const date = computed(() => (now.value, today()))
const week = computed(() => weekRange(date.value))

const ranking = useLeaderboard(() => data.students, () => week.value.dates)
const scored = computed(() => ranking.value.filter((r) => r.total > 0))
const leaders = computed(() => data.classes.map((c) => ({ label: c, row: scored.value.find((r) => r.student.className === c) })).filter((x) => x.row))
const penalties = computed(() => data.students
  .map((student) => ({ student, report: leaveReport({ attendance: data.attendanceOf(student.id), record: data.recordOf(student.id), dates: week.value.dates, baseExitTime: data.settings.baseExitTime, waiver: data.recordOf(student.id).waivers?.[week.value.start] }) }))
  .filter((r) => r.report.penaltyMinutes).sort((a, b) => b.report.penaltyMinutes - a.report.penaltyMinutes))
const readers = computed(() => data.students.map((student) => ({ student, stats: quranStats(data.recordOf(student.id).quran) })).filter((r) => r.stats.lifetime).sort((a, b) => b.stats.lifetime - a.stats.lifetime).slice(0, 10))
const duty = computed(() => data.dutyOf(date.value))
const hadis = computed(() => {
  const day = Math.floor(new Date(`${date.value}T12:00`).getTime() / 864e5)
  return data.hadisler[day % data.hadisler.length]
})
const rankRows = (list) => list.map((r) => ({ key: r.student.id, lead: r.rank, name: fullName(r.student), sub: r.student.className, value: `${r.total} puan` }))

// Yalnızca içeriği olan slaytlar döner.
const slides = computed(() => [
  { title: 'Haftanın ilk 10 talebesi', rows: rankRows(scored.value.slice(0, 10)) },
  { title: 'Sıralamanın devamı', rows: rankRows(scored.value.slice(10, 20)) },
  { title: 'Sınıf birincileri', rows: leaders.value.map(({ label, row }) => ({ key: label, lead: label, name: fullName(row.student), sub: '', value: `${row.total} puan` })) },
  { title: 'Günün görevlileri', duty: duty.value, show: Boolean(duty.value?.cooks?.length || duty.value?.muezzin) },
  { title: 'Günün hadisi', hadis: hadis.value, show: true },
  { title: 'İzne geç çıkacaklar', rows: penalties.value.slice(0, 12).map((r) => ({ key: r.student.id, lead: r.report.exitTime, name: fullName(r.student), sub: r.student.className, value: `+${formatDuration(r.report.penaltyMinutes)}` })) },
  { title: "Kur'an-ı Kerim okuma sıralaması", rows: readers.value.map((r, i) => ({ key: r.student.id, lead: i + 1, name: fullName(r.student), sub: r.student.className, value: r.stats.hatim ? `${r.stats.hatim} hatim, ${r.stats.page}. sayfa` : `${r.stats.page}. sayfa` })) },
].filter((s) => s.show ?? s.rows?.length))
const slide = computed(() => slides.value[index.value % slides.value.length])

function go(n) {
  index.value = (index.value + n + slides.value.length) % slides.value.length
  elapsed.value = 0
}
function onKey(e) {
  if (e.key === 'ArrowRight') go(1)
  else if (e.key === 'ArrowLeft') go(-1)
  else if (e.key === ' ' && e.target === document.body) paused.value = !paused.value
}
const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
let timer
onMounted(() => {
  timer = setInterval(() => {
    now.value = new Date()
    if (!paused.value && ++elapsed.value >= SLIDE_SECONDS) go(1)
  }, 1000)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="flex h-dvh flex-col overflow-hidden bg-emerald-950 text-white">
    <header class="flex items-center gap-4 border-b border-emerald-900 px-8 py-4">
      <img :src="data.settings.logoUrl" alt="" class="size-14 rounded-lg object-cover" />
      <div class="flex-1"><p class="text-2xl font-semibold">{{ data.settings.institutionName }}</p><p class="text-emerald-200">{{ formatDate(date) }}, {{ dayName(date) }}</p></div>
      <div class="flex gap-1 text-emerald-300">
        <button type="button" class="rounded-lg p-2 hover:bg-emerald-900" :aria-label="paused ? 'Devam et' : 'Duraklat'" @click="paused = !paused"><component :is="paused ? Play : Pause" class="size-5" /></button>
        <button type="button" class="rounded-lg p-2 hover:bg-emerald-900" aria-label="Tam ekran" @click="fullscreen"><Maximize class="size-5" /></button>
        <RouterLink to="/" class="rounded-lg p-2 hover:bg-emerald-900" aria-label="Panodan çık"><X class="size-5" /></RouterLink>
      </div>
      <p class="text-4xl font-semibold tabular-nums">{{ now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) }}</p>
    </header>
    <main v-if="data.ready && slide" class="flex min-h-0 flex-1 flex-col px-8 py-6">
      <h1 class="mb-5 text-4xl font-semibold text-amber-300">{{ slide.title }}</h1>
      <ol v-if="slide.rows" class="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-x-10">
        <li v-for="r in slide.rows" :key="r.key" class="flex items-center gap-5 border-b border-emerald-900 text-2xl"><span class="w-20 shrink-0 text-right font-semibold text-amber-300 tabular-nums">{{ r.lead }}</span><span class="min-w-0 flex-1 truncate">{{ r.name }} <span class="text-lg text-emerald-300">{{ r.sub }}</span></span><span class="text-xl whitespace-nowrap text-emerald-100 tabular-nums">{{ r.value }}</span></li>
      </ol>
      <div v-else-if="slide.duty" class="grid flex-1 grid-cols-2 items-center gap-10 text-4xl"><div><p class="mb-3 text-2xl text-emerald-300">Yemekçiler</p><p v-for="c in slide.duty.cooks" :key="c" class="leading-snug">{{ c }}</p></div><div><p class="mb-3 text-2xl text-emerald-300">Müezzin</p><p>{{ slide.duty.muezzin || '–' }}</p></div><p v-if="slide.duty.note" class="col-span-2 text-2xl text-emerald-100">{{ slide.duty.note }}</p></div>
      <figure v-else class="flex flex-1 flex-col justify-center"><blockquote class="max-w-5xl font-serif text-5xl leading-snug text-balance">{{ slide.hadis.text }}</blockquote><figcaption class="mt-6 text-2xl text-emerald-300">{{ slide.hadis.author }}</figcaption></figure>
    </main>
    <p v-else class="flex flex-1 items-center justify-center text-xl text-emerald-200">{{ data.error || 'Yükleniyor…' }}</p>
    <footer v-if="data.settings.announcement" class="bg-amber-300 px-8 py-3 text-xl font-medium text-emerald-950">{{ data.settings.announcement }}</footer>
    <div class="h-1 bg-emerald-900"><div class="h-1 bg-amber-300 transition-[width] duration-1000 ease-linear" :style="{ width: `${(elapsed / SLIDE_SECONDS) * 100}%` }" /></div>
  </div>
</template>
