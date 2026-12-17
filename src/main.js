import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import '@fontsource-variable/figtree'
import './style.css'

createApp(App).use(createPinia()).use(router).mount('#app')

// Yeni sürüm yayınlandığında açık kalmış sekme eski dosyayı bulamazsa sayfa kendiliğinden yenilenir.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('yenilendi') ?? 0)
  if (Date.now() - last < 10_000) return
  sessionStorage.setItem('yenilendi', Date.now())
  event.preventDefault()
  location.reload()
})

// Önceki sürümün service worker'ını temizler (bkz. public/sw.js).
navigator.serviceWorker?.getRegistrations().then((list) => list.forEach((r) => r.update()))
