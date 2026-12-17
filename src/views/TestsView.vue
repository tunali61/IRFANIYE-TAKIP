<script setup>
import { computed, reactive, ref } from 'vue'
import { ArrowLeft, MessageCircle, Pencil, Plus, Trash2 } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { useNotify } from '@/composables/useNotify'
import { TEST_SUBJECTS } from '@/lib/constants'
import { computeTest, scoreLabel, scoreTone } from '@/lib/exams'
import { formatDate, today } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import StudentName from '@/components/StudentName.vue'
import ToneBadge from '@/components/ToneBadge.vue'
import EmptyState from '@/components/EmptyState.vue'

const data = useData()
const ui = useUi()
const notify = useNotify()
const { filter, students } = useStudentFilter()
const subject = ref('')
const form = ref(null)
const rows = reactive({})

const list = computed(() => data.tests.filter((t) => !subject.value || t.subject === subject.value).map((t) => {
  const scores = data.students.map((s) => data.recordOf(s.id).tests?.[t.id]).filter(Boolean).map((r) => computeTest(t, r).score)
  return { ...t, count: scores.length, average: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null }
}))
const meta = computed(() => ({ ...form.value, questionCount: Math.max(1, form.value.questionCount || 1) }))
const entered = computed(() => Object.keys(rows).filter((id) => rows[id]))
const result = (id) => (rows[id] ? computeTest(meta.value, rows[id]) : null)

function open(test) {
  for (const k of Object.keys(rows)) delete rows[k]
  if (test) for (const s of data.students) {
    const r = data.recordOf(s.id).tests?.[test.id]
    if (r) rows[s.id] = { correct: r.correct, wrong: r.wrong }
  }
  form.value = test
    ? { id: test.id, title: test.title, subject: test.subject, topic: test.topic ?? '', date: test.date, questionCount: test.questionCount, wrongPenalty: test.wrongPenalty, createdAt: test.createdAt }
    : { title: '', subject: TEST_SUBJECTS[0], topic: '', date: today(), questionCount: 20, wrongPenalty: 3 }
}
function setCell(id, field, value) {
  const row = { correct: 0, wrong: 0, ...rows[id], [field]: value === '' ? 0 : Number(value) }
  // İki kutu da boşaltılırsa öğrenci teste girmemiş sayılır.
  rows[id] = value === '' && !row.correct && !row.wrong ? null : row
}
async function save() {
  const out = Object.fromEntries(Object.entries(rows).map(([id, r]) => {
    if (!r) return [id, null]
    const { correct, wrong } = computeTest(meta.value, r)
    return [id, { correct, wrong }]
  }))
  if (await ui.run(() => data.saveAssessment('tests', meta.value, out), 'Test kaydedildi.')) form.value = null
}
async function remove(t) {
  if (await ui.confirm({ title: 'Testi sil', message: `"${t.title}" ve ${t.count} öğrencinin sonucu silinecek. Geri alınamaz.`, confirmLabel: 'Sil', danger: true }))
    ui.run(() => data.deleteAssessment('tests', t.id), 'Test silindi.')
}
function send(s) {
  const r = result(s.id)
  notify(s, `${fullName(s)} test sonucu\n${meta.value.title} (${meta.value.subject}), ${formatDate(meta.value.date)}\nDoğru: ${r.correct}, yanlış: ${r.wrong}, boş: ${r.empty}\nNet: ${r.net}\nNot: ${r.score} / 100 (${scoreLabel(r.score)})`)
}
</script>

<template>
  <template v-if="!form">
    <PageHeader title="Testler" text="Etüt testleri ve öğrencilerin doğru, yanlış, net sonuçları.">
      <select v-model="subject" class="input w-auto" aria-label="Ders"><option value="">Tüm dersler</option><option v-for="s in TEST_SUBJECTS" :key="s">{{ s }}</option></select>
      <button type="button" class="btn-primary" @click="open()"><Plus class="size-4" />Yeni test</button>
    </PageHeader>
    <div class="card overflow-x-auto">
      <table v-if="list.length" class="table">
        <thead><tr><th>Test</th><th>Ders</th><th>Tarih</th><th class="num">Soru</th><th class="num">Giren</th><th class="num">Ortalama</th><th><span class="sr-only">İşlem</span></th></tr></thead>
        <tbody>
          <tr v-for="t in list" :key="t.id">
            <td><button type="button" class="text-left font-medium hover:underline" @click="open(t)">{{ t.title }}</button><span class="hint block">{{ t.topic }}</span></td>
            <td>{{ t.subject }}</td><td class="whitespace-nowrap">{{ formatDate(t.date) }}</td><td class="num">{{ t.questionCount }}</td><td class="num">{{ t.count }}</td>
            <td class="num"><ToneBadge v-if="t.average != null" :tone="scoreTone(t.average)">{{ t.average }}</ToneBadge><template v-else>–</template></td>
            <td><div class="flex justify-end"><button type="button" class="btn-icon" aria-label="Düzenle" @click="open(t)"><Pencil class="size-4" /></button><button type="button" class="btn-icon" aria-label="Sil" @click="remove(t)"><Trash2 class="size-4" /></button></div></td>
          </tr>
        </tbody>
      </table>
      <EmptyState v-else>Henüz test yok.</EmptyState>
    </div>
  </template>

  <form v-else @submit.prevent="save">
    <PageHeader :title="form.id ? 'Testi düzenle' : 'Yeni test'" :text="`${entered.length} öğrencinin sonucu girildi`">
      <button type="button" class="btn-ghost" @click="form = null"><ArrowLeft class="size-4" />Listeye dön</button>
      <button class="btn-primary">Kaydet</button>
    </PageHeader>
    <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label class="sm:col-span-2"><span class="label">Test adı</span><input v-model.trim="form.title" required class="input" /></label>
      <label><span class="label">Ders</span><select v-model="form.subject" class="input"><option v-for="s in TEST_SUBJECTS" :key="s">{{ s }}</option></select></label>
      <label><span class="label">Tarih</span><input v-model="form.date" type="date" required class="input" /></label>
      <label class="sm:col-span-2"><span class="label">Ünite veya konu</span><input v-model.trim="form.topic" class="input" /></label>
      <label><span class="label">Soru sayısı</span><input v-model.number="form.questionCount" type="number" min="1" max="200" required class="input" /></label>
      <label><span class="label">Yanlış cezası</span><select v-model.number="form.wrongPenalty" class="input"><option :value="3">3 yanlış 1 doğru</option><option :value="4">4 yanlış 1 doğru</option><option :value="0">Yanlış götürmez</option></select></label>
    </div>
    <StudentFilters :filter="filter" />
    <div class="card overflow-x-auto">
      <table v-if="students.length" class="table">
        <thead><tr><th>Öğrenci</th><th>Doğru</th><th>Yanlış</th><th class="num">Boş</th><th class="num">Net</th><th class="num">Not</th><th><span class="sr-only">İşlem</span></th></tr></thead>
        <tbody>
          <tr v-for="s in students" :key="s.id">
            <td><StudentName :student="s" /></td>
            <td v-for="f in ['correct', 'wrong']" :key="f"><input type="number" inputmode="numeric" min="0" :max="meta.questionCount" class="input w-20" :value="rows[s.id]?.[f] ?? ''" :aria-label="`${fullName(s)} ${f === 'correct' ? 'doğru' : 'yanlış'}`" @input="setCell(s.id, f, $event.target.value)" /></td>
            <template v-if="result(s.id)">
              <td class="num">{{ result(s.id).empty }}</td><td class="num">{{ result(s.id).net }}</td><td class="num"><ToneBadge :tone="scoreTone(result(s.id).score)">{{ result(s.id).score }}</ToneBadge></td>
              <td><button type="button" class="btn-icon" :aria-label="`${fullName(s)} sonucunu velisine gönder`" @click="send(s)"><MessageCircle class="size-5" /></button></td>
            </template>
            <template v-else><td class="num text-slate-300">–</td><td class="num text-slate-300">–</td><td class="num text-slate-300">–</td><td /></template>
          </tr>
        </tbody>
      </table>
      <EmptyState v-else>Gösterilecek öğrenci yok.</EmptyState>
    </div>
  </form>
</template>
