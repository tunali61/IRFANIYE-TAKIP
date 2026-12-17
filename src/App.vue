<script setup>
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSession } from '@/stores/session'
import { useData } from '@/stores/data'
import AppToasts from '@/components/AppToasts.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'

const session = useSession()
const data = useData()
const router = useRouter()

watch(() => session.user, (user, previous) => {
  if (user) return data.connect()
  data.disconnect()
  router.push(previous.role === 'parent' ? '/veli/login' : '/login')
})
</script>

<template>
  <RouterView />
  <AppToasts />
  <ConfirmDialog />
</template>
