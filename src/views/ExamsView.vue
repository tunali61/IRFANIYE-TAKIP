<script setup>
import { computed, ref } from 'vue'
import { ArrowLeft, MessageCircle, Pencil, Plus, Printer, ScanLine, Trash2 } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useNotify } from '@/composables/useNotify'
import { computeExam, EXAM_TEMPLATES } from '@/lib/exams'
import { printExamForms } from '@/lib/examForms'
import { formatDate, today } from '@/lib/dates'
import { fullName } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import StudentName from '@/components/StudentName.vue'
import StatTile from '@/components/StatTile.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'
import QrScanner from '@/components/QrScanner.vue'

const data = useData()
const ui = useUi()
const notify = useNotify()
const examId = ref(null)
const form = ref(null)
const entry = ref(null)
const scanning = ref(false)

const exam = computed(() => data.exams.find((e) => e.id === examId.value))
const participants = (e) => data.students.filter((s) => e.classes?.includes(s.className))
const results = computed(() => {
  if (!exam.value) return []
  const list = participants(exam.value).map((student) => {
    const row = data.recordOf(student.id).exams?.[exam.value.id]
    return { student, row, result: row && computeExam(exam.value, row) }
  })
  const done = list.filter((r) => r.row).sort((a, b) => b.result.score - a.result.score)
  return [...done.map((r, i) => ({ ...r, rank: i + 1 })), ...list.filter((r) => !r.row)]
})
const done = computed(() => results.value.filter((r) => r.row))
const mean = (pick) => (done.value.length ? (done.value.reduce((n, r) => n + pick(r.result), 0) / done.value.length).toFixed(2) : '–')
const entered = (e) => participants(e).filter((s) => data.recordOf(s.id).exams?.[e.id]).length

function create(template) {
  const t = EXAM_TEMPLATES[template]
  form.value = { title: t.title, date: today(), classes: [], subjects: t.subjects() }
}
const edit = (e) => (form.value = JSON.parse(JSON.stringify(e)))
const addSubject = () => form.value.subjects.push({ id: `ders${Date.now()}`, name: '', questionCount: 10, coefficient: 1, wrongPenalty: 3 })
async function saveExam() {
  if (!form.value.classes.length) return ui.toast('En az bir sınıf seçin.', 'error')
  if (!form.value.subjects.length) return ui.toast('En az bir ders ekleyin.', 'error')
  await ui.run(async () => {
    examId.value = await data.saveAssessment('exams', form.value)
    form.value = null
  }, 'Deneme kaydedildi.')
}
async function remove(e) {
  if (!(await ui.confirm({ title: 'Denemeyi sil', message: `"${e.title}" ve girilmiş tüm sonuçları silinecek. Geri alınamaz.`, confirmLabel: 'Sil', danger: true }))) return
  examId.value = null
  ui.run(() => data.deleteAssessment('exams', e.id), 'Deneme silindi.')
}

function openEntry(student) {
  const row = data.recordOf(student.id).exams?.[exam.value.id]
  entry.value = { student, subjects: Object.fromEntries(exam.value.subjects.map((s) => [s.id, { correct: row?.subjects?.[s.id]?.correct ?? '', wrong: row?.subjects?.[s.id]?.wrong ?? '' }])) }
}
const preview = computed(() => entry.value && computeExam(exam.value, entry.value))
async function saveEntry() {
  const subjects = Object.fromEntries(Object.entries(preview.value.subjects).map(([id, r]) => [id, { correct: r.correct, wrong: r.wrong }]))
  if (await ui.run(() => data.saveRecord(entry.value.student.id, `exams/${exam.value.id}`, { subjects }), `${fullName(entry.value.student)} kaydedildi.`)) entry.value = null
}
function onScan(text) {
  const [tag, scannedExam, studentId] = text.split(':')
  if (tag !== 'IRF2') return
  scanning.value = false
  if (scannedExam !== exam.value.id) return ui.toast('Bu form başka bir denemeye ait.', 'error')
  const student = participants(exam.value).find((s) => s.id === studentId)
  if (!student) return ui.toast('Formdaki öğrenci bu denemenin listesinde yok.', 'error')
  openEntry(student)
}
function print() {
  const list = participants(exam.value)
  if (!list.length) return ui.toast('Bu denemenin sınıflarında öğrenci yok.', 'error')
  printExamForms({ exam: exam.value, students: list, institution: data.settings.institutionName }).catch(() => ui.toast('Yazdırma penceresi açılamadı. Açılır pencerelere izin verin.', 'error'))
}
function send({ student, result }) {
  const lines = exam.value.subjects.map((s) => `${s.name}: ${result.subjects[s.id].correct}D ${result.subjects[s.id].wrong}Y, ${result.subjects[s.id].net} net`)
  notify(student, `${fullName(student)} deneme sonucu\n${exam.value.title}, ${formatDate(exam.value.date)}\nPuan: ${result.score.toFixed(2)} / 500\nToplam net: ${result.net}\n\n${lines.join('\n')}`)
}
</script>

<template>
  <form v-if="form" @submit.prevent="saveExam">
    <PageHeader :title="form.id ? 'Denemeyi düzenle' : 'Yeni deneme'"><button type="button" class="btn-ghost" @click="form = null">Vazgeç</button><button class="btn-primary">Kaydet</button></PageHeader>
    <div class="card mb-4 grid gap-4 p-4 sm:grid-cols-3">
      <label class="sm:col-span-2"><span class="label">Deneme adı</span><input v-model.trim="form.title" required class="input" /></label>
      <label><span class="label">Tarih</span><input v-model="form.date" type="date" required class="input" /></label>
      <fieldset class="sm:col-span-3"><legend class="label">Katılacak sınıflar</legend>
        <div class="flex flex-wrap gap-4"><label v-for="c in data.classes" :key="c" class="flex items-center gap-2 text-sm"><input v-model="form.classes" type="checkbox" :value="c" class="size-4 accent-emerald-700" />{{ c }}</label></div>
      </fieldset>
    </div>
    <div class="card overflow-x-auto">
      <table class="table">
        <thead><tr><th>Ders</th><th>Soru</th><th>Katsayı</th><th>Kaç yanlış 1 doğruyu götürür</th><th><span class="sr-only">İşlem</span></th></tr></thead>
        <tbody>
          <tr v-for="(s, i) in form.subjects" :key="s.id">
            <td><input v-model.trim="s.name" required class="input min-w-36" aria-label="Ders adı" /></td>
            <td><input v-model.number="s.questionCount" type="number" min="1" max="50" required class="input w-20" aria-label="Soru sayısı" /></td>
            <td><input v-model.number="s.coefficient" type="number" min="0.1" step="0.1" required class="input w-20" aria-label="Katsayı" /></td>
            <td><input v-model.number="s.wrongPenalty" type="number" min="0" max="5" required class="input w-20" aria-label="Yanlış cezası" /></td>
            <td><button type="button" class="btn-icon" aria-label="Dersi çıkar" @click="form.subjects.splice(i, 1)"><Trash2 class="size-4" /></button></td>
          </tr>
        </tbody>
      </table>
      <div class="border-t border-slate-100 p-3"><button type="button" class="btn-ghost" @click="addSubject"><Plus class="size-4" />Ders ekle</button></div>
    </div>
  </form>

  <template v-else-if="exam">
    <PageHeader :title="exam.title" :text="`${formatDate(exam.date)}, ${exam.classes?.join(', ')}`">
      <button type="button" class="btn-ghost" @click="examId = null"><ArrowLeft class="size-4" />Denemeler</button>
      <button type="button" class="btn-ghost" @click="edit(exam)"><Pencil class="size-4" />Düzenle</button>
      <button type="button" class="btn-ghost" @click="print"><Printer class="size-4" />Cevap formları</button>
      <button type="button" class="btn-primary" @click="scanning = true"><ScanLine class="size-4" />Formun karekodunu okut</button>
    </PageHeader>
    <div class="mb-5 grid grid-cols-3 gap-3"><StatTile label="Sonucu girilen" :value="`${done.length} / ${results.length}`" /><StatTile label="Ortalama puan" :value="mean((r) => r.score)" /><StatTile label="Ortalama net" :value="mean((r) => r.net)" /></div>
    <div class="card overflow-x-auto">
      <table v-if="results.length" class="table">
        <thead><tr><th class="num">Sıra</th><th>Öğrenci</th><th v-for="s in exam.subjects" :key="s.id" class="num">{{ s.name }}</th><th class="num">Net</th><th class="num">Puan</th><th><span class="sr-only">İşlem</span></th></tr></thead>
        <tbody>
          <tr v-for="r in results" :key="r.student.id">
            <td class="num">{{ r.rank ?? '–' }}</td><td><StudentName :student="r.student" /></td>
            <td v-for="s in exam.subjects" :key="s.id" class="num">{{ r.result?.subjects[s.id].net ?? '–' }}</td>
            <td class="num">{{ r.result?.net ?? '–' }}</td><td class="num font-semibold">{{ r.result?.score.toFixed(2) ?? '–' }}</td>
            <td><div class="flex justify-end"><button type="button" class="btn-ghost py-1.5" @click="openEntry(r.student)">{{ r.row ? 'Düzelt' : 'Sonuç gir' }}</button><button type="button" class="btn-icon" :class="{ invisible: !r.row }" :aria-label="`${fullName(r.student)} sonucunu velisine gönder`" @click="send(r)"><MessageCircle class="size-5" /></button></div></td>
          </tr>
        </tbody>
      </table>
      <EmptyState v-else>Bu sınıflarda öğrenci yok.</EmptyState>
    </div>
  </template>

  <template v-else>
    <PageHeader title="Denemeler" text="500 puan üzerinden kurum denemeleri.">
      <button v-for="(t, key) in EXAM_TEMPLATES" :key="key" type="button" class="btn-primary" @click="create(key)"><Plus class="size-4" />{{ t.label }}</button>
    </PageHeader>
    <div class="card overflow-x-auto">
      <table v-if="data.exams.length" class="table">
        <thead><tr><th>Deneme</th><th>Tarih</th><th>Sınıflar</th><th class="num">Sonuç</th><th><span class="sr-only">İşlem</span></th></tr></thead>
        <tbody><tr v-for="e in data.exams" :key="e.id">
          <td><button type="button" class="text-left font-medium hover:underline" @click="examId = e.id">{{ e.title }}</button></td><td class="whitespace-nowrap">{{ formatDate(e.date) }}</td><td>{{ e.classes?.join(', ') }}</td><td class="num">{{ entered(e) }} / {{ participants(e).length }}</td>
          <td class="text-right"><button type="button" class="btn-icon" aria-label="Sil" @click="remove(e)"><Trash2 class="size-4" /></button></td>
        </tr></tbody>
      </table>
      <EmptyState v-else>Henüz deneme yok. Yukarıdan bir şablon seçerek başlayın.</EmptyState>
    </div>
  </template>

  <AppModal v-if="entry" :title="fullName(entry.student)" @close="entry = null">
    <form id="exam-entry" @submit.prevent="saveEntry">
      <table class="table">
        <thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th class="num">Net</th></tr></thead>
        <tbody><tr v-for="s in exam.subjects" :key="s.id"><td>{{ s.name }} <span class="hint">{{ s.questionCount }}</span></td>
          <td v-for="f in ['correct', 'wrong']" :key="f"><input v-model="entry.subjects[s.id][f]" type="number" inputmode="numeric" min="0" :max="s.questionCount" class="input w-20" :aria-label="`${s.name} ${f === 'correct' ? 'doğru' : 'yanlış'}`" /></td>
          <td class="num">{{ preview.subjects[s.id].net }}</td></tr></tbody>
      </table>
    </form>
    <template #footer><p class="mr-auto self-center text-sm">Puan <strong class="tabular-nums">{{ preview.score.toFixed(2) }}</strong></p><button type="button" class="btn-ghost" @click="entry = null">Vazgeç</button><button form="exam-entry" class="btn-primary">Kaydet</button></template>
  </AppModal>
  <QrScanner v-if="scanning" @scan="onScan" @close="scanning = false" />
</template>
