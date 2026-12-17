import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { UserError } from '@/lib/errors'
import * as auth from '@/services/auth'
import { read } from '@/services/db'

// Hesap kaydından oturumu kurar: { role, name, staffId?, parentId?, permissions?, scope? }
async function load(account) {
  if (account.role === 'admin') return { role: 'admin', name: account.name || 'Yönetici' }
  if (account.role === 'staff') {
    const m = await read(`staff/${account.staffId}`)
    if (!m?.active) throw new UserError('Personel kaydınız aktif değil. Kurum yönetimiyle görüşün.')
    return { role: 'staff', staffId: account.staffId, name: m.fullName, scope: m.scope, permissions: m.permissions ?? {} }
  }
  const p = await read(`parents/${account.parentId}`)
  if (!p) throw new UserError('Veli kaydınız bulunamadı. Kurum yönetimiyle görüşün.')
  return { role: 'parent', parentId: account.parentId, name: p.fullName }
}

export const useSession = defineStore('session', () => {
  const user = ref(null)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isParent = computed(() => user.value?.role === 'parent')
  const can = (permission) => isAdmin.value || (user.value?.role === 'staff' && user.value.permissions?.[permission] === true)
  const home = computed(() => (isParent.value ? '/veli' : '/'))

  let restoring
  // Sayfa yenilenince açık oturumu geri getirir; ilk yönlendirme bunu bekler.
  const init = () => (restoring ??= auth.restore()
    .then(async (account) => {
      if (account) user.value = await load(account)
    })
    .catch(console.error))

  async function start(authenticate) {
    try {
      user.value = await load(await authenticate())
    } catch (e) {
      await auth.signOut()
      throw e
    }
  }
  const signIn = (portal, login, password) => start(() => auth.signIn(portal, login, password))
  const setup = (name, email, password) => start(() => auth.setup(name, email, password))
  async function signOut() {
    // Önce tarayıcıdaki oturum silinir; ekran değiştiğinde çıkış kesinleşmiş olur.
    await auth.signOut()
    user.value = null
  }
  return { user, isAdmin, isParent, can, home, init, signIn, setup, signOut }
})
