<script setup>
import { useUi } from '@/stores/ui'
import AppModal from './AppModal.vue'
const ui = useUi()
</script>

<template>
  <AppModal v-if="ui.dialog" :title="ui.dialog.title" @close="ui.answer(false)">
    <p class="text-sm text-slate-600">{{ ui.dialog.message }}</p>
    <template #footer>
      <button type="button" class="btn-ghost" @click="ui.answer(false)">Vazgeç</button>
      <button type="button" :class="ui.dialog.danger ? 'btn-danger' : 'btn-primary'" @click="ui.answer(true)">{{ ui.dialog.confirmLabel }}</button>
    </template>
  </AppModal>
</template>
