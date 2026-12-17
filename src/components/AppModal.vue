<script setup>
import { onMounted, ref } from 'vue'
import { X } from '@lucide/vue'

defineProps({ title: String, wide: Boolean })
const emit = defineEmits(['close'])
const el = ref(null)
onMounted(() => el.value.showModal())
</script>

<template>
  <Teleport to="body">
    <dialog ref="el" :aria-label="title" class="m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-hidden rounded-xl bg-white p-0 text-slate-800 shadow-xl backdrop:bg-slate-900/50 open:flex open:flex-col" :class="wide ? 'max-w-3xl' : 'max-w-lg'" @cancel.prevent="emit('close')">
      <header class="flex items-center justify-between gap-4 border-b border-slate-200 py-3 pr-3 pl-5">
        <h2 class="font-semibold">{{ title }}</h2>
        <button type="button" class="btn-icon" aria-label="Kapat" @click="emit('close')"><X class="size-5" /></button>
      </header>
      <div class="min-h-0 flex-1 overflow-y-auto p-5"><slot /></div>
      <footer v-if="$slots.footer" class="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3"><slot name="footer" /></footer>
    </dialog>
  </Teleport>
</template>
