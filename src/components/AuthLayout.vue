<script setup>
import BuildingScene from './BuildingScene.vue'
defineProps({ title: { type: String, required: true }, intro: String, reverse: Boolean })
</script>

<template>
  <main class="fixed inset-0 flex flex-col overflow-hidden bg-white md:flex-row" :class="{ 'md:flex-row-reverse': reverse }">
    <div class="min-h-0 flex-1"><BuildingScene /></div>
    <div class="flex shrink-0 flex-col justify-center px-6 py-6 sm:px-10 md:w-[26rem] md:px-12 lg:w-[30rem] lg:px-16 [@media(max-height:480px)]:py-3">
      <div class="mx-auto w-full max-w-sm">
        <p class="text-sm font-semibold text-emerald-800">İrfaniye Akademi</p>
        <h1 class="mt-1 text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">{{ title }}</h1>
        <p class="mt-2 text-slate-600 [@media(max-height:580px)]:hidden">{{ intro }}</p>
        <slot />
      </div>
    </div>
  </main>
</template>
