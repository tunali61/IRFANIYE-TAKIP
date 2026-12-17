<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSession } from '@/stores/session'
import { authMessage, needsSetup } from '@/services/auth'
import AuthLayout from '@/components/AuthLayout.vue'
import PasswordInput from '@/components/PasswordInput.vue'

const session = useSession()
const router = useRouter()
const form = ref({ name: '', email: '', password: '' })
const busy = ref(false)
const error = ref('')
needsSetup().then((yes) => yes || session.user || router.replace('/login')).catch((e) => (error.value = authMessage(e)))

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await session.setup(form.value.name, form.value.email, form.value.password)
    await router.replace('/')
  } catch (e) {
    error.value = authMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthLayout title="İlk kurulum" intro="Yönetici hesabını oluşturun. Bu ekran yalnızca bir kez açılır.">
    <form class="mt-6 space-y-4 [@media(max-height:580px)]:mt-3 [@media(max-height:580px)]:space-y-2" @submit.prevent="submit">
      <label class="block"><span class="label">Ad soyad</span><input v-model.trim="form.name" autocomplete="name" required class="input py-2.5 text-base" /></label>
      <label class="block"><span class="label">E-posta</span><input v-model.trim="form.email" type="email" autocomplete="username" required class="input py-2.5 text-base" /></label>
      <PasswordInput v-model="form.password" label="Şifre (en az 8 karakter)" autocomplete="new-password" minlength="8" />
      <p v-if="error" class="text-sm text-red-700" role="alert">{{ error }}</p>
      <button class="btn-primary w-full py-3 text-base" :disabled="busy">{{ busy ? 'Oluşturuluyor…' : 'Yönetici hesabını oluştur' }}</button>
    </form>
  </AuthLayout>
</template>
