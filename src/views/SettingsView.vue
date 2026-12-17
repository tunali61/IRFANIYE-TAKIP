<script setup>
import { ref } from 'vue'
import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { downloadFile } from '@/lib/download'
import { formatDate, today } from '@/lib/dates'
import PageHeader from '@/components/PageHeader.vue'

const data = useData()
const ui = useUi()
const form = ref({ ...data.settings })
const hadisText = ref(data.hadisler.map((h) => `${h.text} | ${h.author}`).join('\n'))

const save = () => ui.run(() => data.saveSettings(form.value), 'Ayarlar kaydedildi.')
function saveHadisler() {
  const list = hadisText.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [text, author = ''] = l.split('|').map((x) => x.trim())
    return { text, author }
  })
  ui.run(() => data.saveHadisler(list), list.length ? `${list.length} hadis kaydedildi.` : 'Varsayılan liste geri yüklendi.')
}
const backup = () => ui.run(async () => downloadFile(`irfaniye-yedek-${today()}.json`, JSON.stringify(await data.exportAll()), 'application/json'))
async function restore(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  let json
  try {
    json = JSON.parse(await file.text())
    if (json.app !== 'irfaniye-takip' || json.version !== 2) throw new Error()
  } catch {
    return ui.toast('Bu dosya bu sistemin yedeği değil.', 'error')
  }
  if (await ui.confirm({ title: 'Yedekten geri yükle', message: `Sistemdeki tüm veriler silinip ${formatDate(json.exportedAt?.slice(0, 10))} tarihli yedekle değiştirilecek. Geri alınamaz.`, confirmLabel: 'Verileri değiştir', danger: true })) ui.run(() => data.importAll(json), 'Yedek geri yüklendi.')
}
</script>

<template>
  <PageHeader title="Ayarlar" />
  <div class="grid items-start gap-5 lg:grid-cols-2">
    <form class="card grid grid-cols-2 gap-4 p-5" @submit.prevent="save">
      <h2 class="col-span-2 font-medium">Kurum</h2>
      <label class="col-span-2"><span class="label">Kurum adı</span><input v-model.trim="form.institutionName" required class="input" /></label>
      <label class="col-span-2"><span class="label">Logo adresi</span><input v-model.trim="form.logoUrl" class="input" /></label>
      <label><span class="label">Öğretim yılı</span><input v-model.trim="form.academicYear" class="input" /></label>
      <label><span class="label">İzin çıkış saati</span><input v-model="form.baseExitTime" type="time" required class="input" /></label>
      <label><span class="label">Pazar dönüş saati</span><input v-model="form.expectedSundayTime" type="time" required class="input" /></label>
      <label><span class="label">Pazartesi dönüş saati (5-6. sınıf)</span><input v-model="form.expectedMondayTime" type="time" required class="input" /></label>
      <label class="col-span-2"><span class="label">Pano duyurusu</span><input v-model.trim="form.announcement" class="input" /></label>
      <div class="col-span-2"><button class="btn-primary">Kaydet</button></div>
    </form>
    <div class="space-y-5">
      <section class="card p-5">
        <h2 class="font-medium">Panodaki hadisler</h2><p class="hint mt-1 mb-3">Her satıra bir hadis: metin | kaynak. Boş bırakıp kaydederseniz varsayılan liste döner.</p>
        <textarea v-model="hadisText" rows="8" class="input" aria-label="Hadis listesi" /><button type="button" class="btn-primary mt-3" @click="saveHadisler">Hadisleri kaydet</button>
      </section>
      <section class="card p-5">
        <h2 class="font-medium">Yedekleme</h2><p class="mt-1 mb-3 text-sm text-slate-600">Yedek dosyası öğrenci ve velilerin kişisel bilgilerini içerir, güvenli bir yerde saklayın.</p>
        <div class="flex flex-wrap gap-2"><button type="button" class="btn-ghost" @click="backup">Yedek indir</button><label class="btn-ghost cursor-pointer focus-within:outline-2">Yedekten geri yükle<input type="file" accept="application/json" class="sr-only" @change="restore" /></label></div>
      </section>
    </div>
  </div>
</template>
