export const PRAYERS = [
  { key: 'sabah', label: 'Sabah' },
  { key: 'ogle', label: 'Öğle' },
  { key: 'ikindi', label: 'İkindi' },
  { key: 'aksam', label: 'Akşam' },
  { key: 'yatsi', label: 'Yatsı' },
]
export const PRAYER_KEYS = PRAYERS.map((p) => p.key)

export const STATUS = {
  VAR: { label: 'Var', tone: 'green' },
  YOK: { label: 'Yok', tone: 'red' },
  GEC: { label: 'Geç', tone: 'amber' },
  TAKKESIZ: { label: 'Takkesiz', tone: 'purple' },
  GEC_TAKKESIZ: { label: 'Geç + Takkesiz', tone: 'purple' },
  IZINLI: { label: 'İzinli', tone: 'teal' },
  OKULDA: { label: 'Okulda', tone: 'sky' },
  IYI: { label: 'İyi', tone: 'green' },
  ORTA: { label: 'Orta', tone: 'amber' },
  KOTU: { label: 'Kötü', tone: 'red' },
  GELDI: { label: 'Geldi', tone: 'green' },
  GELMEDI: { label: 'Gelmedi', tone: 'red' },
}

export const ATTENDANCE_TYPES = {
  namaz: { label: 'Namaz', codes: ['VAR', 'YOK', 'GEC', 'TAKKESIZ', 'IZINLI', 'OKULDA'], fallback: 'VAR' },
  yatak: { label: 'Yatak', codes: ['IYI', 'ORTA', 'KOTU'], fallback: 'IYI' },
  okul: { label: 'Okul dönüşü', codes: ['GELDI', 'GEC', 'GELMEDI'], fallback: 'GELDI' },
}
export const slotLabel = (slot) =>
  PRAYERS.find((p) => p.key === slot)?.label ?? ATTENDANCE_TYPES[slot]?.label ?? slot

export const COURSES = [
  { key: 'turkce', label: 'Türkçe' },
  { key: 'matematik', label: 'Matematik' },
  { key: 'fen', label: 'Fen Bilimleri' },
  { key: 'sosyal', label: 'Sosyal Bilgiler' },
  { key: 'ingilizce', label: 'İngilizce' },
]
export const TEST_SUBJECTS = ['Matematik', 'Türkçe', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü', 'İnkılap Tarihi', 'Arapça', 'Genel Tarama Denemesi']
export const REVIEW_SUBJECTS = ['Kuran-ı Kerim & Ezber', 'Tecvid & Mahreç', 'Ahlak & İlmihal', 'Siyer-i Nebi', 'Ders & Etüt Takibi', 'Genel Düzen & Ahlak']
export const BADGES = ['Haftanın Yıldızı', 'Ezberini Tam Verdi', 'Namazlarını Eksiksiz Kıldı', 'Kılık Kıyafete Özen Gösterdi', 'Derste Çok Aktif', 'Ödevini Yaptı', 'Gelişim Gösteriyor', 'Daha Fazla Gayret Etmeli', 'Tekrar Yapmalı']

// Personele yönetim panelinden tek tek verilen yetkiler.
export const PERMISSIONS = [
  { key: 'yoklama', label: 'Yoklama', hint: 'Namaz, yatak ve okul dönüşü yoklaması, namaz raporları' },
  { key: 'izin', label: 'İzin takibi', hint: 'Hafta sonu çıkışı, izin dönüşü, telafi affı' },
  { key: 'kuran', label: "Kur'an takibi", hint: 'Sayfa ve hatim kaydı' },
  { key: 'akademi', label: 'Akademi', hint: 'Takviye notları, testler, denemeler, gelişim karnesi' },
  { key: 'siralama', label: 'Sıralama', hint: 'Haftanın talebesi ve takdir puanı' },
  { key: 'gorevler', label: 'Günün görevlileri', hint: 'Yemekçi ve müezzin ataması' },
]

export const DEFAULT_SETTINGS = {
  institutionName: 'İrfaniye Akademi',
  logoUrl: '/kurs_logo.jpg',
  academicYear: '2026-2027',
  baseExitTime: '13:00',
  expectedSundayTime: '18:00',
  expectedMondayTime: '08:00',
  announcement: '',
}
