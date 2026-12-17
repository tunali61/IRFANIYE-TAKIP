import { getDatabase, ref, child, query, orderByKey, startAt, onValue, get, update as write, push } from 'firebase/database'
import { app, root } from './firebase'

const database = getDatabase(app)
const base = ref(database, root)

export function subscribe(path, onData, onError, { fromKey } = {}) {
  const target = child(base, path)
  return onValue(fromKey ? query(target, orderByKey(), startAt(fromKey)) : target, (snap) => onData(snap.val()), onError)
}
// Anahtarları yol olan tek bir atomik yazma; null değer siler.
export const update = (changes) => write(base, changes)
// Bağlantı kurulamazsa ekran sonsuza dek beklemesin.
export async function read(path, timeout = 15_000) {
  let timer
  const expired = new Promise((_, reject) => (timer = setTimeout(() => reject(Object.assign(new Error('Zaman aşımı'), { code: 'db/timeout' })), timeout)))
  try {
    return (await Promise.race([get(child(base, path)), expired])).val()
  } finally {
    clearTimeout(timer)
  }
}
export const newId = () => push(base).key
export const onConnection = (cb) => onValue(ref(database, '.info/connected'), (s) => cb(s.val() === true))
