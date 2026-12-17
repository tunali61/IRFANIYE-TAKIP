<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { LayoutDashboard, ClipboardCheck, ChartColumn, DoorOpen, DoorClosed, BookOpen, GraduationCap, FileCheck, FileText, MessageSquareText, Trophy, Utensils, Users, Contact, IdCard, Settings, Tv, Menu, KeyRound, LogOut, X } from '@lucide/vue'
import PasswordModal from '@/components/PasswordModal.vue'
import { useSession } from '@/stores/session'
import { useData } from '@/stores/data'

const session = useSession()
const passwordOpen = ref(false)
const data = useData()
const route = useRoute()
const open = ref(false)
watch(() => route.path, () => (open.value = false))

const GROUPS = [
  { items: [{ to: '/', label: 'Panel', icon: LayoutDashboard }] },
  { title: 'Günlük takip', items: [
    { to: '/yoklama', label: 'Yoklama', icon: ClipboardCheck, permission: 'yoklama' },
    { to: '/namaz-raporu', label: 'Namaz raporu', icon: ChartColumn, permission: 'yoklama' },
    { to: '/izin-cikisi', label: 'İzin çıkışı', icon: DoorOpen, permission: 'izin' },
    { to: '/izin-donusu', label: 'İzin dönüşü', icon: DoorClosed, permission: 'izin' },
    { to: '/gorevliler', label: 'Günün görevlileri', icon: Utensils, permission: 'gorevler' },
  ] },
  { title: 'Eğitim', items: [
    { to: '/kuran', label: "Kur'an takibi", icon: BookOpen, permission: 'kuran' },
    { to: '/takviye', label: 'Takviye notları', icon: GraduationCap, permission: 'akademi' },
    { to: '/testler', label: 'Testler', icon: FileCheck, permission: 'akademi' },
    { to: '/denemeler', label: 'Denemeler', icon: FileText, permission: 'akademi' },
    { to: '/gelisim', label: 'Gelişim karnesi', icon: MessageSquareText, permission: 'akademi' },
    { to: '/siralama', label: 'Sıralama', icon: Trophy, permission: 'siralama' },
  ] },
  { title: 'Yönetim', admin: true, items: [
    { to: '/ogrenciler', label: 'Öğrenciler', icon: Users },
    { to: '/veliler', label: 'Veliler', icon: Contact },
    { to: '/personel', label: 'Personel', icon: IdCard },
    { to: '/ayarlar', label: 'Ayarlar', icon: Settings },
    { to: '/pano', label: 'Koridor panosu', icon: Tv },
  ] },
]
const groups = computed(() =>
  GROUPS.filter((g) => !g.admin || session.isAdmin)
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || session.can(i.permission)) }))
    .filter((g) => g.items.length))
</script>

<template>
  <div class="lg:pl-60">
    <div v-if="open" class="no-print fixed inset-0 z-30 bg-slate-900/50 lg:hidden" @click="open = false" />
    <aside class="no-print fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-emerald-950 text-emerald-50 transition-[translate,visibility] lg:visible lg:translate-x-0" :class="open ? '' : 'invisible -translate-x-full'">
      <div class="flex items-center gap-3 px-4 py-4">
        <img :src="data.settings.logoUrl" alt="" class="size-9 rounded-lg object-cover" />
        <p class="min-w-0 flex-1 truncate font-semibold">{{ data.settings.institutionName }}</p>
        <button type="button" class="p-1 lg:hidden" aria-label="Menüyü kapat" @click="open = false"><X class="size-5" /></button>
      </div>
      <nav class="flex-1 space-y-5 overflow-y-auto px-2 py-2" aria-label="Ana menü">
        <div v-for="(g, i) in groups" :key="i">
          <p v-if="g.title" class="px-3 pb-1 text-xs text-emerald-300/80">{{ g.title }}</p>
          <RouterLink v-for="item in g.items" :key="item.to" :to="item.to" class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-emerald-100 transition-colors hover:bg-emerald-900" exact-active-class="bg-emerald-800 font-medium text-white">
            <component :is="item.icon" class="size-4 shrink-0" />{{ item.label }}
          </RouterLink>
        </div>
      </nav>
      <div class="flex items-center gap-2 border-t border-emerald-900 px-4 py-3">
        <p class="min-w-0 flex-1 truncate text-sm">{{ session.user?.name }}</p>
        <button type="button" class="rounded-lg p-2 hover:bg-emerald-900" aria-label="Şifre değiştir" title="Şifre değiştir" @click="passwordOpen = true"><KeyRound class="size-4" /></button>
        <button type="button" class="rounded-lg p-2 hover:bg-emerald-900" aria-label="Çıkış yap" @click="session.signOut()"><LogOut class="size-4" /></button>
      </div>
    </aside>

    <div class="no-print sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-2 lg:hidden">
      <button type="button" class="btn-icon" aria-label="Menüyü aç" @click="open = true"><Menu class="size-5" /></button>
      <p class="font-medium">{{ route.meta.title }}</p>
    </div>
    <p v-if="!data.online" class="no-print bg-amber-100 px-4 py-2 text-center text-sm text-amber-900" role="status">Bağlantı yok. Değişiklikler bağlantı gelince gönderilecek, sayfayı kapatmayın.</p>

    <PasswordModal v-if="passwordOpen" @close="passwordOpen = false" />
    <main class="mx-auto max-w-7xl p-4 sm:p-6">
      <p v-if="data.error" class="rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">{{ data.error }}</p>
      <p v-else-if="!data.ready" class="py-20 text-center text-sm text-slate-500" role="status">Veriler yükleniyor…</p>
      <RouterView v-else />
    </main>
  </div>
</template>
