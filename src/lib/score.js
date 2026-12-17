import { PRAYER_KEYS } from './constants'
import { computeTest } from './exams'

const PRAYER_POINTS = { VAR: 10, GEC: 5, TAKKESIZ: 5, GEC_TAKKESIZ: 2, YOK: 0 }
const academicPoints = (s) => (s >= 100 ? 50 : s >= 90 ? 40 : s >= 85 ? 30 : Math.round(s / 3))

// Haftanın / ayın talebesi puanı. Kaydı olmayan vakte puan verilmez.
// İzinli ve okulda geçen vakitler öğrencinin sorumluluğundan düşülür, puan tam vakte oranlanır.
export function competitionScore({ attendance, record, taken, tests, dates }) {
  let raw = 0, slots = 0, allSlots = 0, fullDays = 0, bed = 0, school = 0, leave = 0, academic = 0, bonus = 0
  for (const d of dates) {
    const day = attendance?.[d] ?? {}
    let dayCount = 0, dayAttended = 0
    for (const p of PRAYER_KEYS) {
      if (!taken?.[d]?.[p]) continue
      allSlots++
      const st = day[p]?.status
      if (!st || st === 'IZINLI' || st === 'OKULDA') continue
      slots++
      dayCount++
      raw += PRAYER_POINTS[st] ?? 0
      if (st !== 'YOK') dayAttended++
    }
    if (dayCount && dayCount === dayAttended) fullDays++

    bed += { IYI: 15, ORTA: 5 }[day.yatak?.status] ?? 0
    school += { GELDI: 10, GEC: 3 }[day.okul?.status] ?? 0

    const ret = record?.leaveReturns?.[d]
    if (ret?.status === 'VAKTINDE' || ret?.status === 'ERKEN') leave += 25
    else if (ret?.status === 'GEC') leave += 25 - Math.min(25, ret.lateMinutes || 0)

    for (const s of Object.values(record?.courseScores?.[d] ?? {})) academic += academicPoints(s)
  }
  for (const [id, row] of Object.entries(record?.tests ?? {})) {
    const test = tests?.[id]
    if (test && dates.includes(test.date)) academic += academicPoints(computeTest(test, row).score)
  }
  for (const b of Object.values(record?.bonus ?? {})) if (dates.includes(b.date)) bonus += Number(b.points) || 0

  const prayer = (slots ? Math.round((raw / (slots * 10)) * allSlots * 10) : 0) + fullDays * 15
  return { total: prayer + bed + school + leave + academic + bonus, prayer, fullDays, bed, school, leave, academic, bonus }
}

export function rank(rows) {
  return [...rows]
    .sort((a, b) =>
      b.total - a.total || b.prayer - a.prayer || b.fullDays - a.fullDays || b.bed - a.bed || b.academic - a.academic ||
      a.student.firstName.localeCompare(b.student.firstName, 'tr'))
    .map((r, i) => ({ ...r, rank: i + 1 }))
}
