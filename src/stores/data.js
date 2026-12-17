import { defineStore } from 'pinia'
import { computed, reactive, ref, shallowReactive, shallowRef } from 'vue'
import * as backend from '@/services/db'
import { DEFAULT_SETTINGS } from '@/lib/constants'
import { addDays, addMonths, today } from '@/lib/dates'
import { sortStudents } from '@/lib/students'
import { DEFAULT_HADISLER } from '@/lib/hadisler'
import { applyQuranUpdate } from '@/lib/quran'
import { UserError } from '@/lib/errors'
import { loginIds, loginKey } from '@/lib/login'
import { applyChanges, buildLinks } from '@/lib/links'
import { createAuthUser } from '@/services/auth'
import { useSession } from './session'

const withIds = (map) => Object.entries(map ?? {}).map(([id, v]) => ({ id, ...v }))
const clean = (value) => (value === null ? null : JSON.parse(JSON.stringify(value)))
const COMMON = ['settings', 'staffNames', 'taken', 'tests', 'exams']
// Yedeğe giren veriler; giriş hesapları ve türetilen dizinler girmez.
const COLLECTIONS = [...COMMON, 'staff', 'students', 'parents', 'records', 'duties', 'hadisler']
const ALL = [...COLLECTIONS, 'contacts', 'users']

export const useData = defineStore('data', () => {
  const session = useSession()
  const raw = Object.fromEntries(ALL.map((c) => [c, shallowRef(null)]))
  const attendance = shallowReactive({})
  const loaded = reactive({})
  const online = ref(true)
  const error = ref('')

  let unsubs = []
  let attendanceSubs = {}
  // Yoklama büyüyen tek veri; yalnızca gereken tarihten itibaren dinlenir.
  let attendanceFrom = ''

  function listen(path, key, apply, options) {
    unsubs.push(backend.subscribe(path, (v) => {
      apply(v)
      loaded[key] = true
    }, fail, options))
  }
  function fail(err) {
    console.error(err)
    error.value = /permission/i.test(err.message) ? 'Bu veriyi görme yetkiniz yok.' : 'Veritabanına ulaşılamadı.'
  }

  function connect() {
    disconnect()
    const user = session.user
    if (!user) return
    unsubs.push(backend.onConnection((v) => (online.value = v)))
    attendanceFrom = defaultFrom()
    const all = (c) => listen(c, c, (v) => (raw[c].value = v))
    const everyStudent = () => listen('students', 'students', (v) => {
      raw.students.value = v
      syncAttendance(Object.keys(v ?? {}))
    })

    COMMON.forEach(all)
    if (user.role === 'parent') return listenLinked(`parents/${user.parentId}/students`, ['students', 'records'])
    all('duties')
    all('hadisler')
    if (user.role === 'staff' && user.scope !== 'all') return listenLinked(`staffStudents/${user.staffId}`, ['students', 'records', 'contacts'])
    all('records')
    all('contacts')
    everyStudent()
    if (user.role === 'admin') ['staff', 'parents', 'users'].forEach(all)
  }

  // Veli ve yalnızca kendi öğrencilerini gören personel, öğrencileri tek tek dinler.
  function listenLinked(listPath, parts) {
    const subs = {}
    const waiting = new Set()
    const settle = () => {
      if (!waiting.size) loaded.students = loaded.records = true
    }
    const put = (part, id, v) => {
      const { [id]: _, ...rest } = raw[part].value ?? {}
      raw[part].value = v == null ? rest : { ...rest, [id]: v }
    }
    unsubs.push(() => Object.values(subs).flat().forEach((u) => u()))
    unsubs.push(backend.subscribe(listPath, (list) => {
      const ids = Object.keys(list ?? {})
      for (const id of Object.keys(subs).filter((x) => !ids.includes(x))) {
        subs[id].forEach((u) => u())
        delete subs[id]
        parts.forEach((part) => {
          waiting.delete(`${part}/${id}`)
          put(part, id, null)
        })
      }
      for (const id of ids.filter((x) => !subs[x])) {
        parts.forEach((part) => waiting.add(`${part}/${id}`))
        subs[id] = parts.map((part) => {
          const done = (v) => {
            put(part, id, v)
            waiting.delete(`${part}/${id}`)
            settle()
          }
          // Bağ kaldırılınca sunucu erişimi keser; bu bir sayfa hatası değildir.
          return backend.subscribe(`${part}/${id}`, done, () => done(null))
        })
      }
      syncAttendance(ids)
      settle()
    }, fail))
  }

  function disconnect() {
    unsubs.forEach((u) => u())
    Object.values(attendanceSubs).forEach((u) => u())
    unsubs = []
    attendanceSubs = {}
    for (const c of ALL) raw[c].value = null
    for (const k of Object.keys(attendance)) delete attendance[k]
    for (const k of Object.keys(loaded)) delete loaded[k]
    error.value = ''
  }

  const defaultFrom = () => addDays(addMonths(today().slice(0, 7), -1) + '-01', -7)
  function listenAttendance(id) {
    attendanceSubs[id]?.()
    attendanceSubs[id] = backend.subscribe(`attendance/${id}`, (v) => (attendance[id] = v ?? {}), () => delete attendance[id], { fromKey: attendanceFrom })
  }
  function syncAttendance(ids) {
    for (const id of ids) if (!attendanceSubs[id]) listenAttendance(id)
    for (const id of Object.keys(attendanceSubs))
      if (!ids.includes(id)) {
        attendanceSubs[id]()
        delete attendanceSubs[id]
        delete attendance[id]
      }
  }
  // Daha eski bir tarihe bakılınca dinleme aralığını genişletir.
  function ensureAttendance(from) {
    if (!from || from >= attendanceFrom) return
    attendanceFrom = from
    Object.keys(attendanceSubs).forEach(listenAttendance)
  }

  const ready = computed(() => ['settings', 'students', 'records', 'taken'].every((k) => loaded[k]))
  const settings = computed(() => ({ ...DEFAULT_SETTINGS, ...raw.settings.value }))
  const staff = computed(() => withIds(raw.staff.value).sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr')))
  const parents = computed(() => withIds(raw.parents.value).sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr')))
  const allStudents = computed(() => sortStudents(withIds(raw.students.value)))
  const activeStudents = computed(() => allStudents.value.filter((s) => s.active !== false))
  // Oturumdaki kişinin görebileceği aktif öğrenciler.
  const students = computed(() => {
    const u = session.user
    if (u?.role !== 'staff' || u.scope === 'all') return activeStudents.value
    return activeStudents.value.filter((s) => s.etutHocaId === u.staffId || s.dahiliHocaId === u.staffId)
  })
  const classes = computed(() => [...new Set(students.value.map((s) => s.className).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr', { numeric: true })))
  const tests = computed(() => withIds(raw.tests.value).sort((a, b) => b.date.localeCompare(a.date)))
  const exams = computed(() => withIds(raw.exams.value).sort((a, b) => b.date.localeCompare(a.date)))
  const hadisler = computed(() => (raw.hadisler.value ? Object.values(raw.hadisler.value) : DEFAULT_HADISLER))
  const taken = computed(() => raw.taken.value ?? {})
  const testMap = computed(() => raw.tests.value ?? {})

  const studentById = (id) => allStudents.value.find((s) => s.id === id)
  const staffName = (id) => raw.staffNames.value?.[id] ?? ''
  const recordOf = (id) => raw.records.value?.[id] ?? {}
  const attendanceOf = (id) => attendance[id] ?? {}
  const dutyOf = (date) => raw.duties.value?.[date] ?? null
  const parentsOf = (studentId) => parents.value.filter((p) => p.students?.[studentId])
  const phoneOf = (studentId) => raw.contacts.value?.[studentId] ?? ''
  const staffList = computed(() => Object.entries(raw.staffNames.value ?? {}).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'tr')))

  const stamp = () => ({ by: session.user?.name ?? '', at: new Date().toISOString() })
  const write = (changes) => backend.update(Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, clean(v)])))
  const newId = () => backend.newId()
  // Öğrenci ve veli kayıtları değişince türetilen dizinler aynı yazmada yenilenir.
  function writeLinked(changes) {
    const next = applyChanges({ students: raw.students.value ?? {}, parents: raw.parents.value ?? {} }, changes)
    return write({ ...changes, ...buildLinks(next.students, next.parents) })
  }

  const saveSettings = (patch) => write(Object.fromEntries(Object.entries(patch).map(([k, v]) => [`settings/${k}`, v])))

  function saveAttendance(date, slot, entries) {
    const s = stamp()
    const changes = { [`taken/${date}/${slot}`]: s }
    for (const [id, status] of Object.entries(entries)) changes[`attendance/${id}/${date}/${slot}`] = { status, ...s }
    return write(changes)
  }

  function saveStudent({ id, ...student }, parentIds) {
    const key = id ?? newId()
    const changes = { [`students/${key}`]: { active: true, createdAt: new Date().toISOString(), ...student } }
    if (parentIds)
      for (const p of parents.value) {
        const linked = parentIds.includes(p.id)
        if (linked !== Boolean(p.students?.[key])) changes[`parents/${p.id}/students/${key}`] = linked ? true : null
      }
    return writeLinked(changes).then(() => key)
  }
  const importStudents = (rows) => writeLinked(Object.fromEntries(rows.map((r) => [`students/${newId()}`, { ...r, active: true, createdAt: new Date().toISOString() }])))
  function deleteStudent(id) {
    const changes = { [`students/${id}`]: null, [`records/${id}`]: null, [`attendance/${id}`]: null }
    for (const p of parentsOf(id)) changes[`parents/${p.id}/students/${id}`] = null
    return writeLinked(changes)
  }

  async function saveParent({ id, ...parent }) {
    const key = id ?? newId()
    return writeLinked({ [`parents/${key}`]: parent, ...(await loginChanges('parent', key, parent)) })
  }
  const deleteParent = (id) => writeLinked({ [`parents/${id}`]: null, ...removeAccount('parent', id) })

  async function saveStaff({ id, ...member }) {
    const key = id ?? newId()
    return write({ [`staff/${key}`]: member, [`staffNames/${key}`]: member.fullName, ...(await loginChanges('staff', key, member)) })
  }
  function deleteStaff(id) {
    const changes = { [`staff/${id}`]: null, [`staffNames/${id}`]: null, ...removeAccount('staff', id) }
    for (const s of allStudents.value)
      for (const f of ['etutHocaId', 'dahiliHocaId']) if (s[f] === id) changes[`students/${s.id}/${f}`] = null
    return writeLinked(changes)
  }

  // Giriş hesapları. users/{uid} rolü, logins/{özet} ise e-posta veya telefonun hangi hesaba ait olduğunu tutar.
  const accountOf = (role, id) => withIds(raw.users.value).find((u) => u.role === role && u[`${role}Id`] === id)
  async function claimLogins(role, uid, record) {
    const keys = await Promise.all(loginIds(role, record).map((v) => loginKey(role, v)))
    if (!keys.length) throw new UserError(role === 'parent' ? 'Giriş için geçerli bir e-posta veya cep telefonu gerekli.' : 'Giriş için geçerli bir e-posta gerekli.')
    if (withIds(raw.users.value).some((u) => u.id !== uid && keys.some((k) => u.logins?.[k])))
      throw new UserError('Bu e-posta veya telefon başka bir giriş hesabında kullanılıyor.')
    return keys
  }
  const dropLogins = (account) => Object.fromEntries(Object.keys(account?.logins ?? {}).map((k) => [`logins/${k}`, null]))
  function removeAccount(role, id) {
    const account = accountOf(role, id)
    return account ? { [`users/${account.id}`]: null, ...dropLogins(account) } : {}
  }
  // Kişinin e-postası veya telefonu değişince girişi de yeni bilgiye taşınır.
  async function loginChanges(role, id, record) {
    const account = accountOf(role, id)
    if (!account) return {}
    const keys = await claimLogins(role, account.id, record)
    return {
      ...dropLogins(account),
      ...Object.fromEntries(keys.map((k) => [`logins/${k}`, account.authId])),
      [`users/${account.id}/logins`]: Object.fromEntries(keys.map((k) => [k, true])),
    }
  }
  // Hesap açar veya var olanın yerine yenisini koyar; eski şifre o anda geçersiz olur.
  async function openAccount(role, record, password) {
    const keys = await claimLogins(role, accountOf(role, record.id)?.id, record)
    const { uid, authId } = await createAuthUser(password)
    return write({
      ...removeAccount(role, record.id),
      [`users/${uid}`]: { role, [`${role}Id`]: record.id, authId, logins: Object.fromEntries(keys.map((k) => [k, true])), createdAt: new Date().toISOString() },
      ...Object.fromEntries(keys.map((k) => [`logins/${k}`, authId])),
    })
  }
  const closeAccount = (role, id) => write(removeAccount(role, id))

  // records/{öğrenci}/... altına yazan kısa yollar
  const saveRecord = (studentId, path, value) => write({ [`records/${studentId}/${path}`]: value })
  const addRecord = (studentId, collection, value) => saveRecord(studentId, `${collection}/${newId()}`, { ...value, ...stamp() })
  const saveQuran = (studentId, next) =>
    saveRecord(studentId, 'quran', applyQuranUpdate(recordOf(studentId).quran, next, today(), new Date().toISOString()))

  function saveAssessment(kind, { id, ...meta }, rows) {
    const key = id ?? newId()
    const changes = { [`${kind}/${key}`]: { createdAt: new Date().toISOString(), ...meta } }
    for (const [studentId, row] of Object.entries(rows ?? {})) changes[`records/${studentId}/${kind}/${key}`] = row
    return write(changes).then(() => key)
  }
  function deleteAssessment(kind, id) {
    const changes = { [`${kind}/${id}`]: null }
    for (const [studentId, r] of Object.entries(raw.records.value ?? {})) if (r[kind]?.[id]) changes[`records/${studentId}/${kind}/${id}`] = null
    return write(changes)
  }

  const saveDuty = (date, duty) => write({ [`duties/${date}`]: duty })
  const saveHadisler = (list) => write({ hadisler: list.length ? list : null })
  async function exportAll() {
    const parts = await Promise.all([...COLLECTIONS, 'attendance'].map(async (c) => [c, await backend.read(c, 120_000)]))
    return { app: 'irfaniye-takip', version: 2, exportedAt: new Date().toISOString(), data: Object.fromEntries(parts) }
  }
  function importAll(backup) {
    if (backup?.app !== 'irfaniye-takip' || backup.version !== 2 || !backup.data) throw new Error('Geçersiz yedek dosyası')
    const { students, parents } = backup.data
    return write({ ...Object.fromEntries([...COLLECTIONS, 'attendance'].map((c) => [c, backup.data[c] ?? null])), ...buildLinks(students, parents) })
  }

  return {
    connect, disconnect, ensureAttendance, ready, online, error,
    settings, staff, parents, allStudents, activeStudents, students, classes, tests, exams, hadisler, taken, testMap,
    studentById, staffName, recordOf, attendanceOf, dutyOf, parentsOf, phoneOf, staffList, accountOf, openAccount, closeAccount,
    saveSettings, saveAttendance, saveStudent, importStudents, deleteStudent, saveParent, deleteParent, saveStaff, deleteStaff,
    saveRecord, addRecord, saveQuran, saveAssessment, deleteAssessment, saveDuty, saveHadisler, exportAll, importAll,
  }
})
