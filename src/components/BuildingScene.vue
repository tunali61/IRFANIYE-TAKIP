<script setup>
import { computed } from 'vue'

// Kurum binası, günün beş vaktine göre değişen gökyüzü önünde.
const hour = new Date().getHours()
const period = hour < 5 ? 'yatsi' : hour < 9 ? 'sabah' : hour < 15 ? 'ogle' : hour < 17 ? 'ikindi' : hour < 20 ? 'aksam' : 'yatsi'
const SCENES = {
  sabah: { sky: ['#6f9dbd', '#f2cfae'], disc: ['#fff1d6', 210, 400], wall: '#efe9e2', side: '#cfc8c4', roof: '#4b5563', tree: '#42705c', ground: '#37604e' },
  ogle: { sky: ['#5ea6d6', '#d5ebf5'], disc: ['#fffbe8', 250, 130], wall: '#ffffff', side: '#dde3e8', roof: '#475569', tree: '#3c8060', ground: '#2f6b4f' },
  ikindi: { sky: ['#7fb0c9', '#f1d9a0'], disc: ['#fff3c4', 230, 270], wall: '#fbf3e2', side: '#dccfb6', roof: '#57534e', tree: '#577a4a', ground: '#44663d' },
  aksam: { sky: ['#2f3a6b', '#e79a6b'], disc: ['#ffd9a8', 220, 470], wall: '#b9a7b3', side: '#8d7f95', roof: '#2c3050', tree: '#283f4a', ground: '#1f3440', night: true },
  yatsi: { sky: ['#0b1a33', '#27466f'], disc: ['#f4f1de', 240, 150], wall: '#7287a6', side: '#546887', roof: '#3a4d6e', tree: '#12303a', ground: '#0d262e', night: true },
}
const s = SCENES[period]
const windows = computed(() =>
  Array.from({ length: 5 }, (_, row) => Array.from({ length: 8 }, (_, col) => ({
    x: 452 + col * 58, y: 322 + row * 78, lit: s.night && (row * 5 + col * 3) % 7 < 4, delay: ((row * 3 + col * 5) % 11) * 90,
  }))).flat())
const stars = s.night && period === 'yatsi' ? [[90, 90], [380, 70], [520, 160], [700, 60], [860, 130], [960, 230], [120, 260], [610, 230], [420, 220]] : []
</script>

<template>
  <svg viewBox="0 0 1000 900" preserveAspectRatio="xMidYMax slice" class="size-full" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" :stop-color="s.sky[0]" /><stop offset="0.85" :stop-color="s.sky[1]" /></linearGradient></defs>
    <rect x="-2000" y="-2000" width="5000" height="2001" :fill="s.sky[0]" /><rect x="-2000" width="5000" height="900" fill="url(#sky)" />
    <circle v-for="[x, y] in stars" :key="x" :cx="x" :cy="y" r="2" fill="#fff" opacity=".8" />
    <circle :cx="s.disc[1]" :cy="s.disc[2]" r="46" :fill="s.disc[0]" />
    <!-- Çatı katı ve korkuluk -->
    <rect x="440" y="236" width="472" height="52" :fill="s.roof" />
    <path d="M428 236h496M428 222h496" :stroke="s.roof" stroke-width="4" />
    <path :d="Array.from({ length: 32 }, (_, i) => `M${428 + i * 16} 222v14`).join('')" :stroke="s.roof" stroke-width="2" />
    <!-- Cephe; giriş katı fotoğraftaki gibi içeride -->
    <rect x="420" y="288" width="512" height="412" :fill="s.wall" /><rect x="420" y="288" width="512" height="10" :fill="s.side" />
    <rect x="420" y="692" width="512" height="14" :fill="s.side" /><rect x="460" y="706" width="472" height="114" :fill="s.side" />
    <g v-for="w in windows" :key="`${w.x}-${w.y}`">
      <rect :x="w.x - 3" :y="w.y - 3" width="34" height="50" :fill="s.side" /><rect :x="w.x" :y="w.y" width="28" height="44" :fill="s.roof" />
      <rect v-if="w.lit" class="lit" :x="w.x" :y="w.y" width="28" height="44" fill="#ffd98a" :style="{ animationDelay: `${w.delay}ms` }" />
      <path :d="`M${w.x + 14} ${w.y}v44`" :stroke="s.side" stroke-width="2" />
    </g>
    <rect x="664" y="730" width="64" height="90" :fill="s.night ? '#ffd98a' : s.roof" /><path d="M696 730v90" :stroke="s.side" stroke-width="3" />
    <rect v-for="x in [500, 570, 780, 850]" :key="x" :x="x" y="738" width="40" height="46" :fill="s.roof" />
    <!-- Ağaçlar ve zemin -->
    <g :fill="s.tree"><circle cx="330" cy="690" r="62" /><circle cx="376" cy="736" r="48" /><circle cx="284" cy="742" r="52" /><rect x="324" y="740" width="12" height="90" /><circle cx="968" cy="716" r="58" /><circle cx="1010" cy="760" r="52" /><circle cx="60" cy="772" r="44" /><circle cx="110" cy="790" r="34" /></g>
    <rect x="-2000" y="818" width="5000" height="84" :fill="s.ground" />
  </svg>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .lit { animation: light 500ms ease-out backwards; }
  @keyframes light { from { opacity: 0; } }
}
</style>
