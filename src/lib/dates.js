// Tarihler her yerde yerel "YYYY-AA-GG" metni olarak taşınır; UTC'ye çevrilmez.
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']

const pad = (n) => String(n).padStart(2, '0')
const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export const today = () => toStr(new Date())
export const nowTime = () => {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export const dayOfWeek = (s) => parse(s).getDay()
export const dayName = (s) => DAYS[dayOfWeek(s)]
export function addDays(s, n) {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return toStr(d)
}
export function addMonths(month, n) {
  const [y, m] = month.split('-').map(Number)
  return toStr(new Date(y, m - 1 + n, 1, 12)).slice(0, 7)
}
// Hafta Pazar başlar, Cumartesi biter.
export function weekRange(s) {
  const start = addDays(s, -dayOfWeek(s))
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  return { start, end: dates[6], dates }
}
export function monthRange(month) {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  const dates = Array.from({ length: last }, (_, i) => `${month}-${pad(i + 1)}`)
  return { start: dates[0], end: dates[last - 1], dates }
}
export const monthLabel = (month) => `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`
export const formatDate = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : '')
export const formatShort = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1].slice(0, 3)}` : '')
export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
