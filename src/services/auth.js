import { deleteApp, initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword, EmailAuthProvider, getAuth, inMemoryPersistence, reauthenticateWithCredential,
  setPersistence, signInWithEmailAndPassword, signOut as firebaseSignOut, updatePassword,
} from 'firebase/auth'
import { UserError } from '@/lib/errors'
import { loginKey, normalizeLogin } from '@/lib/login'
import { app, config, hasAuth } from './firebase'
import { read, update } from './db'

// Hesapların Firebase'deki adı rastgele bir kimliktir; e-posta ve telefon "logins" dizini üzerinden ona bağlanır.
const authEmail = (authId) => `${authId}@hesap.irfaniye.invalid`
const auth = hasAuth ? getAuth(app) : null
const CLOSED = 'Giriş sistemi henüz açılmadı.'
const WRONG = { staff: 'E-posta veya şifre hatalı.', parent: 'E-posta, telefon veya şifre hatalı.' }

const MESSAGES = {
  'auth/user-disabled': 'Bu hesap kapatılmış. Kurum yönetimiyle görüşün.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.',
  'auth/network-request-failed': 'İnternet bağlantısı yok. Bağlantınızı kontrol edip tekrar deneyin.',
  'auth/configuration-not-found': CLOSED,
  'auth/operation-not-allowed': CLOSED,
  'auth/weak-password': 'Daha uzun bir şifre seçin.',
  'auth/email-already-in-use': 'Bu e-posta ile zaten bir hesap var.',
  'db/timeout': 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.',
}
const isWrong = (e) => ['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/user-not-found', 'auth/wrong-password', 'auth/invalid-email'].includes(e.code)
export function authMessage(error) {
  if (error instanceof UserError) return error.message
  console.error(error)
  if (/permission/i.test(error.message)) return 'Veritabanı erişimi reddetti. Firebase kuralları henüz yayınlanmamış olabilir.'
  return MESSAGES[error.code] ?? 'İşlem tamamlanamadı. Biraz sonra tekrar deneyin.'
}

// Girişten hemen sonra veritabanı bağlantısı yeni kimliği almamış olabilir; kısa aralıkla yeniden denenir.
async function accountOf(uid) {
  for (let attempt = 0; ; attempt++) {
    try {
      const account = await read(`users/${uid}`)
      if (!account) throw new UserError('Bu hesap kapatılmış. Kurum yönetimiyle görüşün.')
      return account
    } catch (e) {
      if (attempt === 3 || !/permission/i.test(e.message)) throw e
      await new Promise((r) => setTimeout(r, 400))
    }
  }
}

// portal: 'staff' | 'parent'
export async function signIn(portal, login, password) {
  if (!auth) throw new UserError(CLOSED)
  const key = await loginKey(portal, login)
  if (!key) throw new UserError(portal === 'parent' ? 'E-posta adresinizi veya cep telefonunuzu kontrol edin.' : 'E-posta adresinizi kontrol edin.')
  const authId = await read(`logins/${key}`)
  // Kurulumda açılan yönetici hesabı dizinde yer almaz, doğrudan kendi e-postasıyla girer.
  const email = authId ? authEmail(authId) : portal === 'staff' ? normalizeLogin(login) : null
  if (!email) throw new UserError(WRONG[portal])
  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password)
    return accountOf(user.uid)
  } catch (e) {
    throw isWrong(e) ? new UserError(WRONG[portal]) : e
  }
}
export async function restore() {
  await auth?.authStateReady()
  return auth?.currentUser ? accountOf(auth.currentUser.uid) : null
}
export const signOut = async () => {
  if (auth) await firebaseSignOut(auth)
}

export const needsSetup = async () => hasAuth && !(await read('kurulum'))
// İlk yönetici hesabı. Veritabanı kuralları bunu yalnızca bir kez kabul eder.
export async function setup(name, email, password) {
  if (!auth) throw new UserError(CLOSED)
  let user
  try {
    ;({ user } = await createUserWithEmailAndPassword(auth, email, password))
  } catch (e) {
    if (e.code !== 'auth/email-already-in-use') throw e
    // Önceki deneme yarıda kalmışsa aynı hesapla devam edilir.
    ;({ user } = await signInWithEmailAndPassword(auth, email, password))
  }
  await update({ [`users/${user.uid}`]: { role: 'admin', name, createdAt: new Date().toISOString() }, kurulum: true })
  return accountOf(user.uid)
}

// Yöneticinin kendi oturumunu bozmadan yeni hesap açar.
export async function createAuthUser(password) {
  if (!auth) throw new UserError(CLOSED)
  const second = initializeApp(config, `hesap-${Date.now()}`)
  try {
    const secondAuth = getAuth(second)
    await setPersistence(secondAuth, inMemoryPersistence)
    const authId = crypto.randomUUID()
    const { user } = await createUserWithEmailAndPassword(secondAuth, authEmail(authId), password)
    return { uid: user.uid, authId }
  } finally {
    await deleteApp(second)
  }
}
export async function changePassword(current, next) {
  const user = auth.currentUser
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current))
  } catch (e) {
    throw isWrong(e) ? new UserError('Şu anki şifreniz hatalı.') : e
  }
  await updatePassword(user, next)
}
