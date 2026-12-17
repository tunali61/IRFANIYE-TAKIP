import { cleanPhone } from './whatsapp'

// Giriş kimliğini tek biçime getirir: e-posta küçük harf, telefon ülke koduyla yalnızca rakam. Geçersizse null.
export function normalizeLogin(text) {
  const value = (text ?? '').trim()
  if (value.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value.toLowerCase() : null
  const phone = cleanPhone(value)
  return /^\d{10,15}$/.test(phone) && !/^90(?!5\d{9}$)/.test(phone) ? phone : null
}

// Veritabanında e-posta veya telefon açık durmasın diye dizin anahtarı özetlenir.
export async function loginKey(portal, text) {
  const id = normalizeLogin(text)
  if (!id) return null
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${portal}:${id}`))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

// Veli e-posta ve telefonla, personel yalnızca e-postayla girer.
export const loginIds = (portal, record) => (portal === 'parent' ? [record.phone, record.email] : [record.email]).filter((v) => normalizeLogin(v))

// Karıştırılan harf ve rakamlar (0/o, 1/l/i) kullanılmaz.
export function generatePassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  let out = ''
  while (out.length < 8) {
    const [n] = crypto.getRandomValues(new Uint8Array(1))
    if (n < 248) out += chars[n % 31]
  }
  return out
}
