export const fullName = (s) => (s ? `${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() : '')

const classKey = (c) => (c || 'ZZZ').toUpperCase().replace('/', '-').replace(/\s+/g, '')

// Sınıf, sonra okul no, sonra ad sırası.
export function sortStudents(list) {
  return [...list].sort((a, b) => {
    const byClass = classKey(a.className).localeCompare(classKey(b.className), 'tr', { numeric: true })
    if (byClass) return byClass
    const noA = parseInt(a.studentNo, 10) || Infinity
    const noB = parseInt(b.studentNo, 10) || Infinity
    if (noA !== noB) return noA - noB
    return fullName(a).localeCompare(fullName(b), 'tr')
  })
}

export const searchKey = (text) =>
  (text ?? '').toString().toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .trim()

export const grade = (className) => parseInt(className, 10) || 0

// Excel'den kopyalanan sekmeyle ayrılmış liste: No, Ad Soyad, Sınıf, Okul, Seviye, Yatakhane
export function parseStudentPaste(text) {
  const rows = []
  const errors = []
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return
    const [studentNo = '', name = '', className = '', school = '', seviye = '', yatakhane = ''] = line.split('\t').map((p) => p.trim())
    const parts = name.split(/\s+/).filter(Boolean)
    if (parts.length < 2 || !className) {
      errors.push(`${i + 1}. satır: ad soyad ve sınıf gerekli`)
      return
    }
    rows.push({ studentNo, firstName: parts.slice(0, -1).join(' '), lastName: parts.at(-1), className: className.toUpperCase(), school, seviye, yatakhane })
  })
  return { rows, errors }
}
