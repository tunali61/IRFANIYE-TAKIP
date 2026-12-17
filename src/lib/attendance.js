import { PRAYER_KEYS } from './constants'

// "Takkesiz" hem Var hem Geç ile birlikte işaretlenebilir; diğer durumlar tek başına durur.
export function nextPrayerStatus(current, pressed) {
  const capless = current === 'TAKKESIZ' || current === 'GEC_TAKKESIZ'
  const late = current === 'GEC' || current === 'GEC_TAKKESIZ'
  if (pressed === 'VAR') return capless ? 'TAKKESIZ' : 'VAR'
  if (pressed === 'GEC') return combine(!late, capless)
  if (pressed === 'TAKKESIZ') return combine(late, !capless)
  return pressed
}
const combine = (late, capless) => (late ? (capless ? 'GEC_TAKKESIZ' : 'GEC') : capless ? 'TAKKESIZ' : 'VAR')

export function isStatusActive(current, code) {
  if (current === 'TAKKESIZ') return code === 'TAKKESIZ' || code === 'VAR'
  if (current === 'GEC_TAKKESIZ') return code === 'TAKKESIZ' || code === 'GEC'
  return current === code
}

const ATTENDED = ['VAR', 'TAKKESIZ', 'GEC', 'GEC_TAKKESIZ']

// attendance: { tarih: { vakit: { status } } }, taken: { tarih: { vakit: {...} } }
// Yoklaması alınmamış vakit sayılmaz; alınmış ama öğrencide kaydı olmayan vakit "Var" kabul edilir.
export function prayerReport(attendance, taken, dates) {
  const counts = { VAR: 0, TAKKESIZ: 0, GEC: 0, GEC_TAKKESIZ: 0, YOK: 0, IZINLI: 0, OKULDA: 0 }
  const byPrayer = Object.fromEntries(PRAYER_KEYS.map((p) => [p, { attended: 0, total: 0 }]))
  const grid = {}
  for (const d of dates) {
    grid[d] = {}
    for (const p of PRAYER_KEYS) {
      if (!taken?.[d]?.[p]) continue
      const status = attendance?.[d]?.[p]?.status ?? 'VAR'
      grid[d][p] = status
      counts[status] = (counts[status] ?? 0) + 1
      if (status === 'IZINLI' || status === 'OKULDA') continue
      byPrayer[p].total++
      if (ATTENDED.includes(status)) byPrayer[p].attended++
    }
  }
  const total = PRAYER_KEYS.reduce((n, p) => n + byPrayer[p].total, 0)
  const attended = PRAYER_KEYS.reduce((n, p) => n + byPrayer[p].attended, 0)
  return { grid, counts, byPrayer, total, attended, rate: total ? Math.round((attended / total) * 100) : null }
}
