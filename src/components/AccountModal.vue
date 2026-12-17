<script setup>
import { computed, ref } from 'vue'
import { Copy, MessageCircle } from '@lucide/vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { generatePassword, loginIds } from '@/lib/login'
import { openWhatsApp } from '@/lib/whatsapp'
import { formatDateTime } from '@/lib/dates'
import AppModal from './AppModal.vue'

// role: 'staff' | 'parent', record: personel veya veli kaydı
const props = defineProps({ role: { type: String, required: true }, record: { type: Object, required: true } })
const emit = defineEmits(['close'])
const data = useData()
const ui = useUi()
const password = ref('')
const busy = ref(false)

const account = computed(() => data.accountOf(props.role, props.record.id))
const ids = computed(() => loginIds(props.role, props.record))
const address = `${location.origin}${props.role === 'parent' ? '/veli/login' : '/login'}`
const message = computed(() => `Sayın ${props.record.fullName},\n${data.settings.institutionName} giriş bilgileriniz:\n\nAdres: ${address}\n${ids.value.length > 1 ? 'Telefon veya e-posta' : 'Kullanıcı'}: ${ids.value.join(' / ')}\nŞifre: ${password.value}\n\nGirdikten sonra şifrenizi değiştirebilirsiniz.`)

async function open() {
  busy.value = true
  const next = generatePassword()
  if (await ui.run(() => data.openAccount(props.role, props.record, next), account.value ? 'Yeni şifre hazır.' : 'Giriş açıldı.')) password.value = next
  busy.value = false
}
async function close() {
  if (!(await ui.confirm({ title: 'Girişi kapat', message: `${props.record.fullName} artık giriş yapamayacak. Kaydı ve öğrencileri etkilenmez.`, confirmLabel: 'Girişi kapat', danger: true }))) return
  if (await ui.run(() => data.closeAccount(props.role, props.record.id), 'Giriş kapatıldı.')) password.value = ''
}
async function copy() {
  await navigator.clipboard.writeText(message.value)
  ui.toast('Kopyalandı.')
}
</script>

<template>
  <AppModal :title="`${record.fullName}, giriş hesabı`" @close="emit('close')">
    <div class="space-y-4 text-sm">
      <p v-if="!ids.length">{{ role === 'parent' ? 'Giriş açmak için önce veliye e-posta veya cep telefonu ekleyin.' : 'Giriş açmak için önce personele e-posta ekleyin.' }}</p>
      <template v-else>
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt class="text-slate-500">Giriş adresi</dt><dd class="break-all">{{ address }}</dd>
          <dt class="text-slate-500">Şununla girer</dt><dd>{{ ids.join(' veya ') }}</dd>
          <template v-if="account"><dt class="text-slate-500">Şifre verildi</dt><dd>{{ formatDateTime(account.createdAt) }}</dd></template>
        </dl>
        <div v-if="password" class="rounded-lg bg-emerald-50 p-4">
          <p class="text-emerald-900">Şifre. Bu pencere kapanınca tekrar gösterilmez.</p>
          <p class="mt-1 text-2xl font-semibold tracking-wide text-slate-900 select-all" data-testid="password">{{ password }}</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <button v-if="record.phone" type="button" class="btn-ghost" @click="openWhatsApp(record.phone, message)"><MessageCircle class="size-4" />WhatsApp ile gönder</button>
            <button type="button" class="btn-ghost" @click="copy"><Copy class="size-4" />Bilgileri kopyala</button>
          </div>
        </div>
        <p v-else-if="account" class="text-slate-600">Şifresini unutan kişiye yeni şifre verin. Eski şifre o anda geçersiz olur.</p>
      </template>
    </div>
    <template #footer>
      <button v-if="account" type="button" class="btn mr-auto text-red-700 hover:bg-red-50" @click="close">Girişi kapat</button>
      <button type="button" class="btn-ghost" @click="emit('close')">Kapat</button>
      <button v-if="ids.length && !password" type="button" class="btn-primary" :disabled="busy" @click="open">{{ account ? 'Yeni şifre ver' : 'Giriş aç' }}</button>
    </template>
  </AppModal>
</template>
