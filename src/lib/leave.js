import { PRAYER_KEYS, STATUS, COURSES, slotLabel } from './constants'
import { dayOfWeek } from './dates'
import { grade } from './students'

export const EXCUSED_QUOTA = 3
export const INFRACTION_MINUTES = 30
export const COURSE_PASS = 85
export const COURSE_MINUTES = 60
export const LATE_MULTIPLIER = 3

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export function addMinutes(time, minutes) {
  const t = toMinutes(time) + minutes
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
export function formatDuration(minutes) {
  if (!minutes) return '0 dk'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return [h && `${h} sa`, m && `${m} dk`].filter(Boolean).join(' ')
}

const isJunior = (student) => [5, 6].includes(grade(student?.className))

// 5-6. sınıfların resmî dönüşü Pazartesi sabahı, diğerlerininki Pazar akşamıdır.
export function expectedReturnTime(student, date, settings) {
  return dayOfWeek(date) === 1 && isJunior(student) ? settings.expectedMondayTime : settings.expectedSundayTime
}

export function evaluateReturn({ student, date, arrivalTime, expectedTime, excuse }) {
  const result = (status, extra) => ({ status, lateMinutes: 0, earlyMinutes: 0, penaltyMinutes: 0, ...extra })
  if (!arrivalTime) return result(excuse ? 'IZINLI' : 'GELMEDI')
  if (dayOfWeek(date) === 0 && isJunior(student)) return result('ERKEN')
  const diff = toMinutes(arrivalTime) - toMinutes(expectedTime) - (excuse?.minutes ?? 0)
  if (diff > 0) return result('GEC', { lateMinutes: diff, penaltyMinutes: diff * LATE_MULTIPLIER })
  if (excuse) return result('IZINLI', { earlyMinutes: -diff })
  if (diff < 0) return result('ERKEN', { earlyMinutes: -diff })
  return result('VAKTINDE')
}

export const RETURN_STATUS = {
  GELMEDI: { label: 'Gelmedi', tone: 'slate' },
  GEC: { label: 'Geç', tone: 'red' },
  VAKTINDE: { label: 'Vaktinde', tone: 'green' },
  ERKEN: { label: 'Erken', tone: 'green' },
  IZINLI: { label: 'İzinli', tone: 'teal' },
}

// Haftalık kusurlardan izin çıkış saatini hesaplar.
// İlk 3 intizam kusuru affedilir; izin dönüşü gecikmesi ve takviye notu cezası doğrudan eklenir.
export function leaveReport({ attendance, record, dates, baseExitTime, waiver }) {
  const items = []
  const addStandard = (date, title, status) =>
    items.push({ date, title, status, kind: 'intizam', minutes: INFRACTION_MINUTES })

  for (const date of dates) {
    const day = attendance?.[date] ?? {}
    for (const p of PRAYER_KEYS) {
      const st = day[p]?.status
      const title = `${slotLabel(p)} namazı`
      if (st === 'GEC_TAKKESIZ') {
        addStandard(date, title, STATUS.GEC.label)
        addStandard(date, title, STATUS.TAKKESIZ.label)
      } else if (['YOK', 'GEC', 'TAKKESIZ'].includes(st)) addStandard(date, title, STATUS[st].label)
    }
    if (['ORTA', 'KOTU'].includes(day.yatak?.status)) addStandard(date, 'Yatak düzeni', STATUS[day.yatak.status].label)
    if (['GEC', 'GELMEDI'].includes(day.okul?.status)) addStandard(date, 'Okul dönüşü', STATUS[day.okul.status].label)

    const ret = record?.leaveReturns?.[date]
    if (ret?.status === 'GEC' && ret.lateMinutes > 0)
      items.push({ date, title: 'İzin dönüşü', status: `${ret.lateMinutes} dk geç`, kind: 'donus', minutes: ret.lateMinutes * LATE_MULTIPLIER })

    for (const c of COURSES) {
      const score = record?.courseScores?.[date]?.[c.key]
      if (score != null && score < COURSE_PASS)
        items.push({ date, title: `${c.label} takviyesi`, status: `${score} / 100`, kind: 'takviye', minutes: COURSE_MINUTES })
    }
  }

  let quota = EXCUSED_QUOTA
  for (const item of items) {
    item.excused = item.kind === 'intizam' && quota > 0
    if (item.excused) quota--
  }
  const rawMinutes = items.reduce((n, i) => n + (i.excused ? 0 : i.minutes), 0)
  const waivedMinutes = waiver ? (waiver.full ? rawMinutes : Math.min(rawMinutes, waiver.minutes || 0)) : 0
  const penaltyMinutes = rawMinutes - waivedMinutes
  return { items, excusedCount: EXCUSED_QUOTA - quota, rawMinutes, waivedMinutes, penaltyMinutes, exitTime: addMinutes(baseExitTime, penaltyMinutes) }
}

export function monthlyReturns(record, month) {
  const rows = Object.entries(record?.leaveReturns ?? {})
    .filter(([d, r]) => d.startsWith(month) && r.status !== 'GELMEDI')
    .map(([date, r]) => ({ date, ...r }))
    .sort((a, b) => a.date.localeCompare(b.date))
  const count = (...s) => rows.filter((r) => s.includes(r.status)).length
  return {
    rows,
    onTime: count('VAKTINDE', 'ERKEN'),
    late: count('GEC'),
    excused: count('IZINLI'),
    lateMinutes: rows.reduce((n, r) => n + (r.lateMinutes || 0), 0),
    penaltyMinutes: rows.reduce((n, r) => n + (r.penaltyMinutes || 0), 0),
  }
}
