<script setup>
import { computed, ref } from 'vue'
import { KeyRound, Pencil, Plus, Trash2 } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { PERMISSIONS } from '@/lib/constants'
import PageHeader from '@/components/PageHeader.vue'
import ToneBadge from '@/components/ToneBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppModal from '@/components/AppModal.vue'
import AccountModal from '@/components/AccountModal.vue'

const data = useData()
const ui = useUi()
const form = ref(null)
const accountId = ref(null)
const accountRecord = computed(() => data.staff.find((x) => x.id === accountId.value))
const assigned = (id) => data.activeStudents.filter((s) => s.etutHocaId === id || s.dahiliHocaId === id).length
const permissionLabels = (m) => PERMISSIONS.filter((p) => m.permissions?.[p.key]).map((p) => p.label)

const open = (m) => (form.value = { fullName: '', title: '', phone: '', email: '', scope: 'own', active: true, ...m, permissions: { ...m?.permissions } })
async function save() {
  if (await ui.run(() => data.saveStaff(form.value), 'Personel kaydedildi.')) form.value = null
}
async function remove(m) {
  const n = assigned(m.id)
  if (await ui.confirm({ title: 'Personeli sil', message: `${m.fullName} silinecek.${n ? ` ${n} öğrencinin hoca ataması boşalacak.` : ''}`, confirmLabel: 'Sil', danger: true })) ui.run(() => data.deleteStaff(m.id), 'Personel silindi.')
}
</script>

<template>
  <PageHeader title="Personel" text="Her personel yalnızca burada verilen ekranları görür."><button type="button" class="btn-primary" @click="open()"><Plus class="size-4" />Personel ekle</button></PageHeader>
  <div class="card overflow-x-auto">
    <table v-if="data.staff.length" class="table">
      <thead><tr><th>Personel</th><th>Telefon</th><th>Gördüğü öğrenciler</th><th>Yetkiler</th><th>Giriş</th><th><span class="sr-only">İşlem</span></th></tr></thead>
      <tbody><tr v-for="m in data.staff" :key="m.id">
        <td><button type="button" class="text-left font-medium hover:underline" @click="open(m)">{{ m.fullName }}</button> <ToneBadge v-if="m.active === false">Pasif</ToneBadge><span class="hint block">{{ m.title }}</span></td><td class="whitespace-nowrap">{{ m.phone || '–' }}</td>
        <td>{{ m.scope === 'all' ? 'Tüm öğrenciler' : `Kendi öğrencileri (${assigned(m.id)})` }}</td><td>{{ permissionLabels(m).join(', ') || 'Yetki verilmedi' }}</td>
        <td><button type="button" class="btn-ghost py-1.5" :aria-label="`${m.fullName} giriş hesabı`" @click="accountId = m.id"><KeyRound class="size-4" :class="data.accountOf('staff', m.id) ? 'text-emerald-700' : 'text-slate-400'" />{{ data.accountOf('staff', m.id) ? 'Açık' : 'Giriş aç' }}</button></td>
        <td><div class="flex justify-end"><button type="button" class="btn-icon" :aria-label="`${m.fullName} düzenle`" @click="open(m)"><Pencil class="size-4" /></button><button type="button" class="btn-icon" :aria-label="`${m.fullName} sil`" @click="remove(m)"><Trash2 class="size-4" /></button></div></td>
      </tr></tbody>
    </table>
    <EmptyState v-else>Henüz personel yok.</EmptyState>
  </div>
  <AppModal v-if="form" :title="form.id ? 'Personeli düzenle' : 'Personel ekle'" @close="form = null">
    <form id="staff" class="space-y-4" @submit.prevent="save">
      <div class="grid grid-cols-2 gap-4">
        <label><span class="label">Ad soyad</span><input v-model.trim="form.fullName" required class="input" /></label><label><span class="label">Görevi</span><input v-model.trim="form.title" class="input" /></label>
        <label><span class="label">Telefon</span><input v-model.trim="form.phone" type="tel" class="input" /></label><label><span class="label">E-posta</span><input v-model.trim="form.email" type="email" class="input" /></label>
      </div>
      <label class="block"><span class="label">Hangi öğrencileri görsün?</span><select v-model="form.scope" class="input"><option value="own">Yalnızca etüt veya dahili hocası olduğu öğrenciler</option><option value="all">Tüm öğrenciler</option></select></label>
      <fieldset><legend class="label">Yetkiler</legend><div class="space-y-2"><label v-for="p in PERMISSIONS" :key="p.key" class="flex items-start gap-3 text-sm"><input v-model="form.permissions[p.key]" type="checkbox" class="mt-0.5 size-4 accent-emerald-700" /><span>{{ p.label }}<span class="hint block">{{ p.hint }}</span></span></label></div></fieldset>
      <label class="flex items-center gap-2 text-sm"><input v-model="form.active" type="checkbox" class="size-4 accent-emerald-700" />Aktif personel</label>
    </form>
    <template #footer><button type="button" class="btn-ghost" @click="form = null">Vazgeç</button><button form="staff" class="btn-primary">Kaydet</button></template>
  </AppModal>
  <AccountModal v-if="accountRecord" role="staff" :record="accountRecord" @close="accountId = null" />
</template>
