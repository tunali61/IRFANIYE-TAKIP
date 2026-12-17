<script setup>
import { fullName } from '@/lib/students'
defineProps({ student: { type: Object, required: true } })
</script>

<template>
  <div class="min-w-0">
    <p class="truncate font-medium text-slate-900">{{ fullName(student) }}</p>
    <p class="hint tabular-nums">{{ [student.className, student.studentNo && `No ${student.studentNo}`].filter(Boolean).join(' · ') }}</p>
  </div>
</template>
