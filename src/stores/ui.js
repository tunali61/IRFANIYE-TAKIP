import { defineStore } from 'pinia'
import { ref } from 'vue'
import { UserError } from '@/lib/errors'

export const useUi = defineStore('ui', () => {
  const toasts = ref([])
  const dialog = ref(null)
  let n = 0

  function toast(message, tone = 'success') {
    const id = ++n
    toasts.value.push({ id, message, tone })
    setTimeout(() => (toasts.value = toasts.value.filter((t) => t.id !== id)), tone === 'error' ? 7000 : 3500)
  }
  const confirm = (options) => new Promise((resolve) => (dialog.value = { confirmLabel: 'Onayla', ...options, resolve }))
  function answer(value) {
    dialog.value?.resolve(value)
    dialog.value = null
  }
  // Kayıt işlemlerini sarar: hata olursa kullanıcı görür, başarı mesajı yalnızca yazma tamamlanınca çıkar.
  async function run(task, success) {
    try {
      await task()
      if (success) toast(success)
      return true
    } catch (err) {
      console.error(err)
      toast(err instanceof UserError ? err.message : /permission/i.test(err?.message ?? '') ? 'Kaydedilemedi: bu işlem için yetkiniz yok.' : 'Kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.', 'error')
      return false
    }
  }
  return { toasts, dialog, toast, confirm, answer, run }
})
