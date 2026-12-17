import { describe, it, expect } from 'vitest'
import { weekRange, monthRange, addMonths } from '../src/lib/dates'
import { nextPrayerStatus, prayerReport } from '../src/lib/attendance'
import { evaluateReturn, expectedReturnTime, leaveReport } from '../src/lib/leave'
import { computeTest, computeExam, EXAM_TEMPLATES } from '../src/lib/exams'
import { applyQuranUpdate, quranStats } from '../src/lib/quran'
import { competitionScore } from '../src/lib/score'
import { parseStudentPaste, sortStudents } from '../src/lib/students'
import { cleanPhone } from '../src/lib/whatsapp'

const SUN = '2026-12-13', MON = '2026-12-14', SAT = '2026-12-19'
const week = weekRange('2026-12-17').dates
const st = (status) => ({ status })

describe('tarih', () => {
  it('hafta Pazar başlar, Cumartesi biter', () => {
    expect(week[0]).toBe(SUN)
    expect(week[6]).toBe(SAT)
    expect(weekRange(SUN).start).toBe(SUN)
  })
  it('ay sonları ve yıl geçişi', () => {
    expect(monthRange('2028-02').dates).toHaveLength(29)
    expect(addMonths('2026-12', 1)).toBe('2027-01')
  })
})

describe('yoklama', () => {
  it('takkesiz, var ve geç ile birleşir', () => {
    expect(nextPrayerStatus('VAR', 'TAKKESIZ')).toBe('TAKKESIZ')
    expect(nextPrayerStatus('TAKKESIZ', 'GEC')).toBe('GEC_TAKKESIZ')
    expect(nextPrayerStatus('GEC_TAKKESIZ', 'TAKKESIZ')).toBe('GEC')
    expect(nextPrayerStatus('GEC', 'GEC')).toBe('VAR')
    expect(nextPrayerStatus('GEC_TAKKESIZ', 'YOK')).toBe('YOK')
    expect(nextPrayerStatus('YOK', 'GEC')).toBe('GEC')
  })
  it('alınmamış vakit ve izinli orana girmez', () => {
    const r = prayerReport({ [MON]: { sabah: st('YOK'), ogle: st('IZINLI') } }, { [MON]: { sabah: {}, ogle: {}, ikindi: {} } }, week)
    expect(r.total).toBe(2)
    expect(r.rate).toBe(50)
    expect(prayerReport({}, {}, week).rate).toBeNull()
  })
})

describe('izin', () => {
  const settings = { expectedSundayTime: '18:00', expectedMondayTime: '08:00' }
  it('5-6. sınıf Pazar ne zaman gelirse erken, Pazartesi 08:00 esas', () => {
    const s = { className: '5-A' }
    expect(expectedReturnTime(s, MON, settings)).toBe('08:00')
    expect(evaluateReturn({ student: s, date: SUN, arrivalTime: '22:00', expectedTime: '18:00' }).status).toBe('ERKEN')
    expect(evaluateReturn({ student: s, date: MON, arrivalTime: '08:10', expectedTime: '08:00' }).penaltyMinutes).toBe(30)
  })
  it('mazeret süresi aşılırsa yalnızca aşan kısım cezalı', () => {
    const base = { student: { className: '8-A' }, date: SUN, expectedTime: '18:00', excuse: { minutes: 60 } }
    expect(evaluateReturn({ ...base, arrivalTime: '18:45' }).status).toBe('IZINLI')
    expect(evaluateReturn({ ...base, arrivalTime: '19:05' })).toMatchObject({ status: 'GEC', lateMinutes: 5, penaltyMinutes: 15 })
  })
  const attendance = { [MON]: { sabah: st('YOK'), ogle: st('GEC_TAKKESIZ'), yatak: st('KOTU'), okul: st('GEC') } }
  it('ilk 3 kusur affedilir, kalanı 30 dk', () => {
    const r = leaveReport({ attendance, record: {}, dates: week, baseExitTime: '13:00' })
    expect(r.items).toHaveLength(5)
    expect(r.penaltyMinutes).toBe(60)
    expect(r.exitTime).toBe('14:00')
  })
  it('dönüş gecikmesi ve 85 altı not kotaya girmez', () => {
    const record = { leaveReturns: { [SUN]: { status: 'GEC', lateMinutes: 10 } }, courseScores: { [SAT]: { matematik: 84, fen: 85 } } }
    const r = leaveReport({ attendance: {}, record, dates: week, baseExitTime: '13:00' })
    expect(r.penaltyMinutes).toBe(90)
  })
  it('kısmi ve tam af', () => {
    const args = { attendance, record: {}, dates: week, baseExitTime: '13:00' }
    expect(leaveReport({ ...args, waiver: { minutes: 20 } }).exitTime).toBe('13:40')
    expect(leaveReport({ ...args, waiver: { full: true } }).exitTime).toBe('13:00')
  })
})

describe('sınav', () => {
  it('3 yanlış 1 doğruyu götürür, toplam soru sayısını aşmaz', () => {
    expect(computeTest({ questionCount: 20, wrongPenalty: 3 }, { correct: 15, wrong: 3 })).toMatchObject({ net: 14, empty: 2, score: 70 })
    expect(computeTest({ questionCount: 20, wrongPenalty: 3 }, { correct: 18, wrong: 9 }).wrong).toBe(2)
  })
  it('tam doğru 500, boş kağıt 100', () => {
    for (const t of Object.values(EXAM_TEMPLATES)) {
      const exam = { subjects: t.subjects() }
      const full = { subjects: Object.fromEntries(exam.subjects.map((s) => [s.id, { correct: s.questionCount }])) }
      expect(computeExam(exam, full).score).toBe(500)
      expect(computeExam(exam, {}).score).toBe(100)
    }
  })
})

describe("kur'an", () => {
  it('okunan sayfa hatim geçişinde de doğru', () => {
    const a = applyQuranUpdate(null, { page: 600 }, MON, 'x')
    const b = applyQuranUpdate(a, { page: 5, hatim: 1 }, SAT, 'y')
    expect(b.history[SAT].read).toBe(9)
    expect(quranStats({ page: 21 }).juz).toBe(2)
  })
})

describe('puan', () => {
  const taken = { [MON]: Object.fromEntries(['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'].map((k) => [k, {}])) }
  it('tam gün 50 + 15, okulda geçen vakit orana yansımaz', () => {
    const all = Object.fromEntries(Object.keys(taken[MON]).map((k) => [k, st('VAR')]))
    const run = (day) => competitionScore({ attendance: { [MON]: day }, taken, dates: week })
    expect(run(all).total).toBe(65)
    expect(run({ ...all, ogle: st('OKULDA') }).total).toBe(65)
    expect(run({ ...all, ogle: st('YOK') }).total).toBe(40)
    expect(run({}).total).toBe(0)
  })
})

describe('öğrenci', () => {
  it('excel yapıştırma', () => {
    const r = parseStudentPaste('12\tAli Can Deniz\t5-a\n\n13\tTekad\t6-A')
    expect(r.rows).toEqual([expect.objectContaining({ firstName: 'Ali Can', lastName: 'Deniz', className: '5-A' })])
    expect(r.errors).toHaveLength(1)
  })
  it('sınıf ve numara sırası', () => {
    const list = [{ className: '8-A', studentNo: '1' }, { className: '5-B', studentNo: '10' }, { className: '5-B', studentNo: '9' }]
    expect(sortStudents(list).map((s) => s.studentNo)).toEqual(['9', '10', '1'])
  })
  it('telefon', () => expect(cleanPhone('0555 123 45 67')).toBe('905551234567'))
})
