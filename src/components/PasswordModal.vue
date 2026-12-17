<script setup>
import { ref } from 'vue'
import { authMessage, changePassword } from '@/services/auth'
import { useUi } from '@/stores/ui'
import AppModal from './AppModal.vue'
import PasswordInput from './PasswordInput.vue'

const emit = defineEmits(['close'])
const ui = useUi()
const current = ref('')
const next = ref('')
const error = ref('')
const busy = ref(false)
async function save() {
  busy.value = true
  error.value = ''
  try {
    await changePassword(current.value, next.value)
    ui.toast('Şifreniz değişti.')
    emit('close')
  } catch (e) {
    error.value = authMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AppModal title="Şifre değiştir" @close="emit('close')">
    <form id="password" class="space-y-4" @submit.prevent="save">
      <PasswordInput v-model="current" label="Şu anki şifre" autocomplete="current-password" />
      <PasswordInput v-model="next" label="Yeni şifre (en az 8 karakter)" autocomplete="new-password" minlength="8" />
      <p v-if="error" class="text-sm text-red-700" role="alert">{{ error }}</p>
    </form>
    <template #footer><button type="button" class="btn-ghost" @click="emit('close')">Vazgeç</button><button form="password" class="btn-primary" :disabled="busy">Değiştir</button></template>
  </AppModal>
</template>
