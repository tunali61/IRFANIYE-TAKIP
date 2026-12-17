import { describe, expect, it } from 'vitest'
import { generatePassword, loginKey, normalizeLogin } from '@/lib/login'
import { applyChanges, buildLinks } from '@/lib/links'

describe('giriş kimliği', () => {
  it('telefonun farklı yazımları aynı kimliktir', () => {
    for (const v of ['0500 111 22 33', '5001112233', '+90 (500) 111-22-33', '00905001112233']) expect(normalizeLogin(v)).toBe('905001112233')
  })
  it('e-postada büyük harf fark etmez', () => expect(normalizeLogin(' Veli@Ornek.COM ')).toBe('veli@ornek.com'))
  it('eksik numara ve bozuk e-posta geçersizdir', () => {
    for (const v of ['', '0500 11', '0212 111 22 33', 'veli@', 'ali']) expect(normalizeLogin(v)).toBeNull()
  })
  it('veli ve personel dizinleri ayrıdır', async () => expect(await loginKey('parent', 'a@b.co')).not.toBe(await loginKey('staff', 'a@b.co')))
  it('şifre 8 karakterdir, karışan harf içermez', () => {
    for (let i = 0; i < 200; i++) expect(generatePassword()).toMatch(/^[a-hjkmnp-z2-9]{8}$/)
  })
})

describe('türetilen dizinler', () => {
  it('silinen öğrenciyi bırakmaz', () => {
    const state = { students: { a: { etutHocaId: 'h1', dahiliHocaId: 'h2' }, b: { etutHocaId: 'h1' } }, parents: { v: { phone: '1', students: { a: true, b: true } } } }
    const next = applyChanges(state, { 'students/b': null, 'parents/v/students/b': null, 'records/b': null })
    expect(buildLinks(next.students, next.parents)).toEqual({ staffStudents: { h1: { a: true }, h2: { a: true } }, contacts: { a: '1' } })
    expect(state.students.b).toBeTruthy()
  })
})
