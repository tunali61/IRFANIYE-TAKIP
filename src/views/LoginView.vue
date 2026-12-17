<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSession } from '@/stores/session'
import { authMessage, needsSetup } from '@/services/auth'
import AuthLayout from '@/components/AuthLayout.vue'
import PasswordInput from '@/components/PasswordInput.vue'

const props = defineProps({ portal: { type: String, required: true } })
const session = useSession()
const router = useRouter()
const login = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

const text = computed(() => (props.portal === 'parent'
  ? { title: 'Veli girişi', intro: 'Öğrencinizin yoklama, izin ve ders durumunu görün.', login: 'E-posta veya cep telefonu', ask: 'Kurumda görevli misiniz?', link: 'Personel girişi', to: '/login' }
  : { title: 'Personel girişi', intro: 'Yönetici ve hocalar buradan girer.', login: 'E-posta', ask: 'Öğrenci velisi misiniz?', link: 'Veli girişi', to: '/veli/login' }))
watch(() => props.portal, () => {
  login.value = password.value = error.value = ''
})
// Henüz yönetici hesabı yoksa kuruluma yönlendirir.
if (props.portal === 'staff') needsSetup().then((yes) => yes && router.replace('/kurulum')).catch(console.error)

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await session.signIn(props.portal, login.value, password.value)
    await router.replace(session.home)
  } catch (e) {
    error.value = authMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthLayout :title="text.title" :intro="text.intro" :reverse="portal === 'parent'">
    <form class="mt-6 space-y-4 [@media(max-height:580px)]:mt-3 [@media(max-height:580px)]:space-y-2" @submit.prevent="submit">
      <label class="block"><span class="label">{{ text.login }}</span><input v-model="login" name="username" type="text" inputmode="email" autocapitalize="none" spellcheck="false" autocomplete="username" required class="input py-2.5 text-base" /></label>
      <PasswordInput v-model="password" autocomplete="current-password" />
      <p v-if="error" class="text-sm text-red-700" role="alert">{{ error }}</p>
      <button class="btn-primary w-full py-3 text-base" :disabled="busy">{{ busy ? 'Giriş yapılıyor…' : 'Giriş yap' }}</button>
    </form>
    <p class="mt-5 text-sm text-slate-600 [@media(max-height:580px)]:mt-2">{{ text.ask }} <RouterLink :to="text.to" class="font-semibold text-emerald-800 underline underline-offset-4">{{ text.link }}</RouterLink></p>
  </AuthLayout>
</template>
