<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import AppModal from './AppModal.vue'

const emit = defineEmits(['scan', 'close'])
const video = ref(null)
const error = ref('')
let stream, timer
let closed = false

onMounted(async () => {
  try {
    const [{ default: jsQR }, media] = await Promise.all([import('jsqr'), navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })])
    stream = media
    if (closed) return stop()
    video.value.srcObject = stream
    await video.value.play()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    timer = setInterval(() => {
      const { videoWidth: w, videoHeight: h } = video.value ?? {}
      if (!w) return
      canvas.width = w
      canvas.height = h
      ctx.drawImage(video.value, 0, 0)
      const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h)
      if (code?.data) emit('scan', code.data)
    }, 250)
  } catch {
    error.value = 'Kameraya ulaşılamadı. Tarayıcı izinlerini kontrol edin veya listeden "Sonuç gir" düğmesini kullanın.'
  }
})
function stop() {
  clearInterval(timer)
  stream?.getTracks().forEach((t) => t.stop())
}
onBeforeUnmount(() => {
  closed = true
  stop()
})
</script>

<template>
  <AppModal title="Formun karekodunu okutun" @close="emit('close')">
    <p v-if="error" class="text-sm text-red-700">{{ error }}</p>
    <template v-else>
      <video ref="video" class="aspect-video w-full rounded-lg bg-slate-900 object-cover" playsinline muted />
      <p class="mt-3 text-sm text-slate-600">Karekod öğrenciyi bulur ve sonuç giriş ekranını açar. Doğru ve yanlış sayılarını siz girersiniz.</p>
    </template>
  </AppModal>
</template>
