import { computed, toValue } from 'vue'
import { useData } from '@/stores/data'
import { competitionScore, rank } from '@/lib/score'

// students ve dates: değer, ref veya fonksiyon
export function useLeaderboard(students, dates) {
  const data = useData()
  return computed(() => rank(toValue(students).map((student) => ({
    student,
    ...competitionScore({ attendance: data.attendanceOf(student.id), record: data.recordOf(student.id), taken: data.taken, tests: data.testMap, dates: toValue(dates) }),
  }))))
}
