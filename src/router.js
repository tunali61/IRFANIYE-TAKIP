import { createRouter, createWebHistory } from 'vue-router'
import { useSession } from '@/stores/session'

const staff = (path, name, title, load, permission) => ({ path, name, component: load, meta: { title, roles: ['admin', 'staff'], permission } })
const admin = (path, name, title, load) => ({ path, name, component: load, meta: { title, roles: ['admin'] } })

const routes = [
  { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue'), props: { portal: 'staff' }, meta: { title: 'Personel girişi', public: true } },
  { path: '/veli/login', name: 'veli-login', component: () => import('@/views/LoginView.vue'), props: { portal: 'parent' }, meta: { title: 'Veli girişi', public: true } },
  { path: '/kurulum', name: 'kurulum', component: () => import('@/views/SetupView.vue'), meta: { title: 'Kurulum', public: true } },
  {
    path: '/',
    component: () => import('@/views/StaffLayout.vue'),
    children: [
      staff('', 'panel', 'Panel', () => import('@/views/DashboardView.vue')),
      staff('yoklama', 'yoklama', 'Yoklama', () => import('@/views/AttendanceView.vue'), 'yoklama'),
      staff('namaz-raporu', 'namaz-raporu', 'Namaz raporu', () => import('@/views/PrayerReportView.vue'), 'yoklama'),
      staff('izin-cikisi', 'izin-cikisi', 'İzin çıkışı', () => import('@/views/LeaveExitView.vue'), 'izin'),
      staff('izin-donusu', 'izin-donusu', 'İzin dönüşü', () => import('@/views/LeaveReturnView.vue'), 'izin'),
      staff('kuran', 'kuran', "Kur'an takibi", () => import('@/views/QuranView.vue'), 'kuran'),
      staff('takviye', 'takviye', 'Takviye notları', () => import('@/views/CourseScoresView.vue'), 'akademi'),
      staff('testler', 'testler', 'Testler', () => import('@/views/TestsView.vue'), 'akademi'),
      staff('denemeler', 'denemeler', 'Denemeler', () => import('@/views/ExamsView.vue'), 'akademi'),
      staff('gelisim', 'gelisim', 'Gelişim karnesi', () => import('@/views/ReviewsView.vue'), 'akademi'),
      staff('siralama', 'siralama', 'Sıralama', () => import('@/views/LeaderboardView.vue'), 'siralama'),
      staff('gorevliler', 'gorevliler', 'Günün görevlileri', () => import('@/views/DutiesView.vue'), 'gorevler'),
      admin('ogrenciler', 'ogrenciler', 'Öğrenciler', () => import('@/views/StudentsView.vue')),
      admin('veliler', 'veliler', 'Veliler', () => import('@/views/ParentsView.vue')),
      admin('personel', 'personel', 'Personel', () => import('@/views/StaffView.vue')),
      admin('ayarlar', 'ayarlar', 'Ayarlar', () => import('@/views/SettingsView.vue')),
    ],
  },
  { path: '/veli', name: 'veli', component: () => import('@/views/ParentView.vue'), meta: { title: 'Veli paneli', roles: ['parent'] } },
  { path: '/pano', name: 'pano', component: () => import('@/views/BoardView.vue'), meta: { title: 'Pano', roles: ['admin'] } },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({ history: createWebHistory(), routes, scrollBehavior: () => ({ top: 0 }) })

router.beforeEach(async (to) => {
  // Eski sürümün önbellek kırma bağlantıları (?v=..&t=..) yer imlerinde kalmış olabilir.
  if (to.query.v || to.query.build) return { path: to.path }
  const session = useSession()
  await session.init()
  if (to.meta.public) return session.user ? session.home : true
  if (!session.user) return to.meta.roles.includes('parent') ? '/veli/login' : '/login'
  if (!to.meta.roles.includes(session.user.role)) return session.home
  if (to.meta.permission && !session.can(to.meta.permission)) return session.home
})
router.afterEach((to) => (document.title = `${to.meta.title} · İrfaniye Akademi`))

export default router
