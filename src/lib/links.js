// Öğrenci ve veli kayıtlarından türetilen dizinler. Personel yalnızca kendi öğrencisini ve onun veli telefonunu
// okuyabilsin diye ayrı tutulur; veritabanı kuralları bunlara bakar.
export function buildLinks(students, parents) {
  const staffStudents = {}
  const contacts = {}
  for (const [id, s] of Object.entries(students ?? {}))
    for (const staffId of [s.etutHocaId, s.dahiliHocaId]) if (staffId) (staffStudents[staffId] ??= {})[id] = true
  for (const p of Object.values(parents ?? {}))
    for (const id of Object.keys(p.students ?? {})) if (p.phone && students?.[id]) contacts[id] ??= p.phone
  return { staffStudents, contacts }
}

// "students/x" veya "parents/y/students/x" gibi yol değişikliklerini mevcut verinin kopyasına uygular.
export function applyChanges(state, changes) {
  const next = structuredClone(state)
  for (const [path, value] of Object.entries(changes)) {
    const keys = path.split('/')
    if (!(keys[0] in next)) continue
    let node = next
    for (const k of keys.slice(0, -1)) node = node[k] ??= {}
    if (value === null) delete node[keys.at(-1)]
    else node[keys.at(-1)] = value
  }
  return next
}
