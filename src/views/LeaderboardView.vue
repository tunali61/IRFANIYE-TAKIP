<script setup>
import { computed, ref, watch } from 'vue'
import { Award, Plus, Trash2 } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { useLeaderboard } from '@/composables/useLeaderboard'
import { formatDate, formatShort, monthLabel, monthRange, today, weekRange } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import PeriodNav from '@/components/PeriodNav.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'

const data = useData()
const ui = useUi()
const { filter, students } = useStudentFilter()
const unit = ref('week')
const date = ref(today())
const bonusFor = ref(null)
const bonus = ref({ points: 10, reason: '' })
const certificate = ref(null)

const range = computed(() => (unit.value === 'week' ? weekRange(date.value) : monthRange(date.value.slice(0, 7))))
watch(range, (r) => data.ensureAttendance(r.start), { immediate: true })
const rows = useLeaderboard(students, () => range.value.dates)
const COLS = [['prayer', 'Namaz'], ['bed', 'Yatak'], ['school', 'Okul dönüşü'], ['leave', 'İzin dönüşü'], ['academic', 'Akademi'], ['bonus', 'Takdir']]
const periodLabel = computed(() => (unit.value === 'week' ? `${formatShort(range.value.start)} – ${formatDate(range.value.end)}` : monthLabel(date.value.slice(0, 7))))
const bonuses = computed(() => Object.entries(data.recordOf(bonusFor.value?.id).bonus ?? {}).map(([id, b]) => ({ id, ...b })).sort((a, b) => b.date.localeCompare(a.date)))

async function addBonus() {
  if (await ui.run(() => data.addRecord(bonusFor.value.id, 'bonus', { ...bonus.value, date: today() }), 'Puan eklendi.')) bonus.value = { points: 10, reason: '' }
}
const removeBonus = (id) => ui.run(() => data.saveRecord(bonusFor.value.id, `bonus/${id}`, null), 'Puan silindi.')
const print = () => window.print()
</script>

<template>
  <div :class="{ 'no-print': certificate }">
    <PageHeader :title="unit === 'week' ? 'Haftanın talebesi' : 'Ayın talebesi'" text="Namaz, düzen, dönüş, ders ve takdir puanlarının toplamı. Hafta Pazar başlar.">
      <SegmentedControl v-model="unit" :options="[{ key: 'week', label: 'Haftalık' }, { key: 'month', label: 'Aylık' }]" label="Dönem" />
      <PeriodNav v-model="date" :unit="unit" />
    </PageHeader>
    <StudentFilters :filter="filter" />
    <div class="card overflow-x-auto">
      <table v-if="rows.length" class="table">
        <thead><tr><th class="num">Sıra</th><th>Öğrenci</th><th v-for="[k, l] in COLS" :key="k" class="num">{{ l }}</th><th class="num">Toplam</th><th class="no-print"><span class="sr-only">İşlem</span></th></tr></thead>
        <tbody><tr v-for="r in rows" :key="r.student.id">
          <td class="num font-semibold" :class="{ 'text-amber-600': r.rank <= 3 }">{{ r.rank }}</td><td><StudentName :student="r.student" /></td><td v-for="[k] in COLS" :key="k" class="num">{{ r[k] }}</td><td class="num font-semibold">{{ r.total }}</td>
          <td class="no-print"><div class="flex justify-end"><button type="button" class="btn-icon" title="Takdir puanı" :aria-label="`${fullName(r.student)} takdir puanı`" @click="bonusFor = r.student"><Plus class="size-5" /></button><button type="button" class="btn-icon" title="Belge" :aria-label="`${fullName(r.student)} için belge`" @click="certificate = r"><Award class="size-5" /></button></div></td>
        </tr></tbody>
      </table>
      <EmptyState v-else>Gösterilecek öğrenci yok.</EmptyState>
    </div>
  </div>

  <AppModal v-if="bonusFor" :title="`${fullName(bonusFor)}, takdir puanı`" @close="bonusFor = null">
    <form class="flex flex-wrap items-end gap-2" @submit.prevent="addBonus">
      <label><span class="label">Puan</span><input v-model.number="bonus.points" type="number" min="-100" max="100" required class="input w-24" /></label>
      <label class="min-w-40 flex-1"><span class="label">Sebep</span><input v-model.trim="bonus.reason" required class="input" /></label><button class="btn-primary">Ekle</button>
    </form>
    <ul class="mt-4 divide-y divide-slate-100 text-sm"><li v-for="b in bonuses" :key="b.id" class="flex items-center justify-between gap-3 py-2"><span><strong class="tabular-nums">{{ b.points }}</strong> {{ b.reason }}<span class="hint block">{{ b.by }}, {{ formatDate(b.date) }}</span></span><button type="button" class="btn-icon" aria-label="Sil" @click="removeBonus(b.id)"><Trash2 class="size-4" /></button></li></ul>
  </AppModal>

  <div v-if="certificate" class="fixed inset-0 z-50 overflow-auto bg-white p-6 print:static">
    <div class="no-print mb-6 flex justify-center gap-2"><button type="button" class="btn-ghost" @click="certificate = null">Kapat</button><button type="button" class="btn-primary" @click="print">Yazdır veya PDF kaydet</button></div>
    <article class="mx-auto flex aspect-[297/200] max-w-4xl flex-col items-center justify-center border-8 border-double border-emerald-800 p-8 text-center">
      <img :src="data.settings.logoUrl" alt="" class="mb-4 h-20 rounded" />
      <p class="text-lg">{{ data.settings.institutionName }}</p><h1 class="mt-2 font-serif text-4xl font-semibold text-emerald-900">Takdir Belgesi</h1>
      <p class="mt-8 font-serif text-3xl">{{ fullName(certificate.student) }}</p><p class="mt-1 text-slate-600">{{ certificate.student.className }}</p>
      <p class="mt-6 max-w-xl text-lg">{{ periodLabel }} döneminde {{ certificate.total }} puanla {{ certificate.rank }}. olarak gösterdiği gayret ve güzel ahlaktan dolayı tebrik ederiz.</p>
    </article>
  </div>
</template>
