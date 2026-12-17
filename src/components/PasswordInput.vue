<script setup>
import { ref } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'
defineOptions({ inheritAttrs: false })
defineProps({ label: { type: String, default: 'Şifre' } })
const model = defineModel({ type: String })
const visible = ref(false)
</script>

<template>
  <div class="relative">
    <label class="block"><span class="label">{{ label }}</span><input v-model="model" v-bind="$attrs" :type="visible ? 'text' : 'password'" required class="input py-2.5 pr-11 text-base" /></label>
    <button type="button" class="btn-icon absolute right-1 bottom-1" :aria-label="visible ? 'Şifreyi gizle' : 'Şifreyi göster'" @click="visible = !visible"><component :is="visible ? EyeOff : Eye" class="size-5" /></button>
  </div>
</template>
