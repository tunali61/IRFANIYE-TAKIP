const round2 = (n) => Math.round(n * 100) / 100
const clampInt = (v, max) => Math.min(max, Math.max(0, parseInt(v, 10) || 0))

export function computeNet(row, questionCount, wrongPenalty) {
  const correct = clampInt(row?.correct, questionCount)
  const wrong = clampInt(row?.wrong, questionCount - correct)
  const net = Math.max(0, round2(correct - (wrongPenalty > 0 ? wrong / wrongPenalty : 0)))
  return { correct, wrong, empty: questionCount - correct - wrong, net }
}

export function computeTest(test, row) {
  const r = computeNet(row, test.questionCount, test.wrongPenalty)
  return { ...r, score: Math.round((r.net / test.questionCount) * 100) }
}

// Ağırlıklı netin tam puana oranı 100 taban puanın üstüne 400 puanlık ölçeğe yayılır.
export function computeExam(exam, row) {
  const subjects = {}
  let net = 0, weighted = 0, max = 0
  for (const s of exam.subjects ?? []) {
    const r = computeNet(row?.subjects?.[s.id], s.questionCount, s.wrongPenalty)
    subjects[s.id] = r
    net += r.net
    weighted += r.net * s.coefficient
    max += s.questionCount * s.coefficient
  }
  return { subjects, net: round2(net), score: max ? round2(100 + (weighted / max) * 400) : 0 }
}

const subject = (id, name, questionCount, coefficient) => ({ id, name, questionCount, coefficient, wrongPenalty: 3 })
export const EXAM_TEMPLATES = {
  lgs: {
    label: 'LGS denemesi (90 soru)',
    title: 'LGS Deneme Sınavı',
    subjects: () => [
      subject('turkce', 'Türkçe', 20, 4), subject('inkilap', 'İnkılap Tarihi', 10, 1), subject('din', 'Din Kültürü', 10, 1),
      subject('ingilizce', 'İngilizce', 10, 1), subject('matematik', 'Matematik', 20, 4), subject('fen', 'Fen Bilimleri', 20, 4),
    ],
  },
  ara: {
    label: 'Ara sınıf denemesi (75 soru)',
    title: 'Ara Sınıf Deneme Sınavı',
    subjects: () => [
      subject('turkce', 'Türkçe', 15, 4), subject('sosyal', 'Sosyal Bilgiler', 10, 2), subject('din', 'Din Kültürü', 10, 2),
      subject('ingilizce', 'İngilizce', 10, 2), subject('matematik', 'Matematik', 15, 4), subject('fen', 'Fen Bilimleri', 15, 4),
    ],
  },
}

export const scoreTone = (score) => (score >= 85 ? 'green' : score >= 70 ? 'sky' : score >= 50 ? 'amber' : 'red')
export const scoreLabel = (score) => (score >= 85 ? 'Pekiyi' : score >= 70 ? 'İyi' : score >= 50 ? 'Orta' : 'Gayret etmeli')
