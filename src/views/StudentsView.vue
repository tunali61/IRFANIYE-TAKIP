<script setup>
import { computed, ref } from 'vue'
import { ClipboardPaste, Download, Pencil, Plus, Trash2 } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { useStudentFilter } from '@/composables/useStudentFilter'
import { fullName, parseStudentPaste } from '@/lib/students'
import { downloadFile } from '@/lib/download'
import { today } from '@/lib/dates'
import PageHeader from '@/components/PageHeader.vue'
import StudentFilters from '@/components/StudentFilters.vue'
import ToneBadge from '@/components/ToneBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'

const data = useData()
const ui = useUi()
const showPassive = ref(false)
const source = computed(() => (showPassive.value ? data.allStudents : data.activeStudents))
const { filter, students } = useStudentFilter(source)
const form = ref(null)
const parentIds = ref([])
const paste = ref(null)
const parsed = computed(() => parseStudentPaste(paste.value ?? ''))

const parentNames = (id) => data.parentsOf(id).map((p) => p.fullName).join(', ')
function open(student) {
  parentIds.value = student ? data.parentsOf(student.id).map((p) => p.id) : []
  form.value = { studentNo: '', firstName: '', lastName: '', className: '', school: '', seviye: '', yatakhane: '', etutHocaId: '', dahiliHocaId: '', active: true, ...student }
}
async function save() {
  const s = { ...form.value, className: form.value.className.toUpperCase() }
  if (s.studentNo && data.allStudents.some((x) => x.id !== s.id && x.studentNo === s.studentNo)) return ui.toast(`${s.studentNo} numarası başka bir öğrencide kayıtlı.`, 'error')
  if (await ui.run(() => data.saveStudent(s, parentIds.value), 'Öğrenci kaydedildi.')) form.value = null
}
async function remove(s) {
  if (await ui.confirm({ title: 'Öğrenciyi sil', message: `${fullName(s)} ile birlikte tüm yoklama, not ve izin kayıtları silinecek. Geri alınamaz. Kaydı saklamak için bunun yerine öğrenciyi pasife alabilirsiniz.`, confirmLabel: 'Kalıcı olarak sil', danger: true }))
    ui.run(() => data.deleteStudent(s.id), 'Öğrenci silindi.')
}
async function importRows() {
  const { rows } = parsed.value
  if (await ui.run(() => data.importStudents(rows), `${rows.length} öğrenci eklendi.`)) paste.value = null
}
function exportCsv() {
  // =, +, -, @ ile başlayan hücreleri Excel formül sanmasın.
  const cell = (v) => `"${String(v ?? '').replace(/^(?=[=+\-@])/, "'").replace(/"/g, '""')}"`
  const head = ['No', 'Ad', 'Soyad', 'Sınıf', 'Okul', 'Seviye', 'Yatakhane', 'Etüt hocası', 'Dahili hoca', 'Veli', 'Veli telefonu']
  const lines = students.value.map((s) => [s.studentNo, s.firstName, s.lastName, s.className, s.school, s.seviye, s.yatakhane, data.staffName(s.etutHocaId), data.staffName(s.dahiliHocaId), parentNames(s.id), data.phoneOf(s.id)])
  downloadFile(`ogrenciler-${today()}.csv`, '\ufeff' + [head, ...lines].map((r) => r.map(cell).join(';')).join('\r\n'), 'text/csv')
}
</script>

<template>
  <PageHeader title="Öğrenciler" :text="`${data.activeStudents.length} aktif öğrenci`">
    <button type="button" class="btn-ghost" @click="exportCsv"><Download class="size-4" />Excel'e aktar</button>
    <button type="button" class="btn-ghost" @click="paste = ''"><ClipboardPaste class="size-4" />Excel'den yapıştır</button>
    <button type="button" class="btn-primary" @click="open()"><Plus class="size-4" />Öğrenci ekle</button>
  </PageHeader>
  <StudentFilters :filter="filter"><label class="flex items-center gap-2 text-sm"><input v-model="showPassive" type="checkbox" class="size-4 accent-emerald-700" />Pasifleri göster</label></StudentFilters>
  <div class="card overflow-x-auto">
    <table v-if="students.length" class="table">
      <thead><tr><th>No</th><th>Ad soyad</th><th>Sınıf</th><th>Etüt hocası</th><th>Dahili hoca</th><th>Yatakhane</th><th>Veli</th><th><span class="sr-only">İşlem</span></th></tr></thead>
      <tbody><tr v-for="s in students" :key="s.id">
        <td class="tabular-nums">{{ s.studentNo }}</td><td><button type="button" class="text-left font-medium hover:underline" @click="open(s)">{{ fullName(s) }}</button> <ToneBadge v-if="s.active === false">Pasif</ToneBadge></td><td>{{ s.className }}</td><td>{{ data.staffName(s.etutHocaId) || '–' }}</td><td>{{ data.staffName(s.dahiliHocaId) || '–' }}</td><td>{{ s.yatakhane || '–' }}</td>
        <td><template v-if="parentNames(s.id)">{{ parentNames(s.id) }}</template><ToneBadge v-else tone="amber">Veli yok</ToneBadge></td>
        <td><div class="flex justify-end"><button type="button" class="btn-icon" :aria-label="`${fullName(s)} düzenle`" @click="open(s)"><Pencil class="size-4" /></button><button type="button" class="btn-icon" :aria-label="`${fullName(s)} sil`" @click="remove(s)"><Trash2 class="size-4" /></button></div></td>
      </tr></tbody>
    </table>
    <EmptyState v-else>Gösterilecek öğrenci yok.</EmptyState>
  </div>

  <AppModal v-if="form" :title="form.id ? 'Öğrenciyi düzenle' : 'Öğrenci ekle'" @close="form = null">
    <form id="student" class="grid grid-cols-2 gap-4" @submit.prevent="save">
      <label><span class="label">Ad</span><input v-model.trim="form.firstName" required class="input" /></label>
      <label><span class="label">Soyad</span><input v-model.trim="form.lastName" required class="input" /></label>
      <label><span class="label">Öğrenci no</span><input v-model.trim="form.studentNo" class="input" /></label>
      <label><span class="label">Sınıf</span><input v-model.trim="form.className" required list="classes" placeholder="5-A" class="input" /><datalist id="classes"><option v-for="c in data.classes" :key="c" :value="c" /></datalist></label>
      <label v-for="[k, l] in [['etutHocaId', 'Etüt hocası'], ['dahiliHocaId', 'Dahili hoca']]" :key="k"><span class="label">{{ l }}</span><select v-model="form[k]" class="input"><option value="">Atanmadı</option><option v-for="m in data.staff" :key="m.id" :value="m.id">{{ m.fullName }}</option></select></label>
      <label><span class="label">Okul</span><input v-model.trim="form.school" class="input" /></label>
      <label><span class="label">Yatakhane</span><input v-model.trim="form.yatakhane" class="input" /></label>
      <label><span class="label">Seviye</span><input v-model.trim="form.seviye" class="input" /></label>
      <label class="flex items-center gap-2 self-end pb-2 text-sm"><input v-model="form.active" type="checkbox" class="size-4 accent-emerald-700" />Aktif öğrenci</label>
      <fieldset class="col-span-2"><legend class="label">Veliler</legend>
        <div v-if="data.parents.length" class="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-3"><label v-for="p in data.parents" :key="p.id" class="flex items-center gap-2 text-sm"><input v-model="parentIds" type="checkbox" :value="p.id" class="size-4 accent-emerald-700" />{{ p.fullName }}</label></div>
        <p v-else class="hint">Önce Veliler ekranından veli ekleyin.</p>
      </fieldset>
    </form>
    <template #footer><button type="button" class="btn-ghost" @click="form = null">Vazgeç</button><button form="student" class="btn-primary">Kaydet</button></template>
  </AppModal>

  <AppModal v-if="paste !== null" title="Excel'den yapıştır" wide @close="paste = null">
    <p class="mb-2 text-sm text-slate-600">Excel'de şu sırayla sütunları seçip kopyalayın: No, Ad Soyad, Sınıf, Okul, Seviye, Yatakhane. Başlık satırını almayın.</p>
    <textarea v-model="paste" rows="8" class="input font-mono" aria-label="Öğrenci listesi" />
    <p v-if="parsed.rows.length" class="mt-2 text-sm">{{ parsed.rows.length }} öğrenci bulundu. İlki: {{ fullName(parsed.rows[0]) }}, {{ parsed.rows[0].className }}</p>
    <ul class="mt-2 text-sm text-red-700"><li v-for="e in parsed.errors" :key="e">{{ e }}</li></ul>
    <template #footer><button type="button" class="btn-ghost" @click="paste = null">Vazgeç</button><button type="button" class="btn-primary" :disabled="!parsed.rows.length || parsed.errors.length > 0" @click="importRows">{{ parsed.rows.length }} öğrenciyi ekle</button></template>
  </AppModal>
</template>
