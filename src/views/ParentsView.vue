<script setup>
import { computed, ref } from 'vue'
import { KeyRound, Pencil, Plus, Search, Trash2 } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { fullName, searchKey } from '@/lib/students'
import PageHeader from '@/components/PageHeader.vue'
import ToneBadge from '@/components/ToneBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'
import AccountModal from '@/components/AccountModal.vue'

const data = useData()
const ui = useUi()
const search = ref('')
const form = ref(null)
const accountId = ref(null)
const accountRecord = computed(() => data.parents.find((x) => x.id === accountId.value))
const studentSearch = ref('')

const children = (p) => data.allStudents.filter((s) => p.students?.[s.id])
const list = computed(() => data.parents.filter((p) => searchKey(`${p.fullName} ${p.phone} ${children(p).map(fullName).join(' ')}`).includes(searchKey(search.value))))
const choices = computed(() => data.allStudents.filter((s) => form.value.studentIds.includes(s.id) || searchKey(`${fullName(s)} ${s.className}`).includes(searchKey(studentSearch.value))))

function open(p) {
  studentSearch.value = ''
  form.value = { id: p?.id, fullName: p?.fullName ?? '', phone: p?.phone ?? '', email: p?.email ?? '', studentIds: Object.keys(p?.students ?? {}) }
}
async function save() {
  const { studentIds, ...p } = form.value
  const students = Object.fromEntries(studentIds.map((id) => [id, true]))
  if (await ui.run(() => data.saveParent({ ...p, students }), 'Veli kaydedildi.')) form.value = null
}
async function remove(p) {
  if (await ui.confirm({ title: 'Veliyi sil', message: `${p.fullName} silinecek. Öğrenci kayıtları etkilenmez.`, confirmLabel: 'Sil', danger: true })) ui.run(() => data.deleteParent(p.id), 'Veli silindi.')
}
</script>

<template>
  <PageHeader title="Veliler" text="Veli yalnızca burada kendisine bağlanan öğrencileri görür."><button type="button" class="btn-primary" @click="open()"><Plus class="size-4" />Veli ekle</button></PageHeader>
  <label class="relative mb-4 block max-w-xs"><Search class="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" /><input v-model="search" type="search" class="input pl-9" placeholder="Veli, öğrenci veya telefon ara" aria-label="Veli ara" /></label>
  <div class="card overflow-x-auto">
    <table v-if="list.length" class="table">
      <thead><tr><th>Veli</th><th>Telefon</th><th>E-posta</th><th>Öğrencileri</th><th>Giriş</th><th><span class="sr-only">İşlem</span></th></tr></thead>
      <tbody><tr v-for="p in list" :key="p.id">
        <td><button type="button" class="text-left font-medium hover:underline" @click="open(p)">{{ p.fullName }}</button></td><td class="whitespace-nowrap">{{ p.phone || '–' }}</td><td>{{ p.email || '–' }}</td>
        <td><template v-if="children(p).length">{{ children(p).map((s) => `${fullName(s)} (${s.className})`).join(', ') }}</template><ToneBadge v-else tone="amber">Öğrenci bağlı değil</ToneBadge></td>
        <td><button type="button" class="btn-ghost py-1.5" :aria-label="`${p.fullName} giriş hesabı`" @click="accountId = p.id"><KeyRound class="size-4" :class="data.accountOf('parent', p.id) ? 'text-emerald-700' : 'text-slate-400'" />{{ data.accountOf('parent', p.id) ? 'Açık' : 'Giriş aç' }}</button></td>
        <td><div class="flex justify-end"><button type="button" class="btn-icon" :aria-label="`${p.fullName} düzenle`" @click="open(p)"><Pencil class="size-4" /></button><button type="button" class="btn-icon" :aria-label="`${p.fullName} sil`" @click="remove(p)"><Trash2 class="size-4" /></button></div></td>
      </tr></tbody>
    </table>
    <EmptyState v-else>Gösterilecek veli yok.</EmptyState>
  </div>
  <AppModal v-if="form" :title="form.id ? 'Veliyi düzenle' : 'Veli ekle'" @close="form = null">
    <form id="parent" class="space-y-4" @submit.prevent="save">
      <label class="block"><span class="label">Ad soyad</span><input v-model.trim="form.fullName" required class="input" /></label>
      <div class="grid grid-cols-2 gap-4"><label><span class="label">Telefon</span><input v-model.trim="form.phone" type="tel" placeholder="05xx xxx xx xx" class="input" /></label><label><span class="label">E-posta</span><input v-model.trim="form.email" type="email" class="input" /></label></div>
      <fieldset><legend class="label">Öğrencileri</legend><input v-model="studentSearch" type="search" class="input mb-2" placeholder="Öğrenci ara" aria-label="Öğrenci ara" />
        <div class="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-3"><label v-for="s in choices" :key="s.id" class="flex items-center gap-2 text-sm"><input v-model="form.studentIds" type="checkbox" :value="s.id" class="size-4 accent-emerald-700" />{{ fullName(s) }} <span class="hint">{{ s.className }}</span></label><p v-if="!choices.length" class="hint">Öğrenci bulunamadı.</p></div>
      </fieldset>
    </form>
    <template #footer><button type="button" class="btn-ghost" @click="form = null">Vazgeç</button><button form="parent" class="btn-primary">Kaydet</button></template>
  </AppModal>
  <AccountModal v-if="accountRecord" role="parent" :record="accountRecord" @close="accountId = null" />
</template>
