import { computed, reactive } from 'vue'
import { useData } from '@/stores/data'
import { fullName, searchKey } from '@/lib/students'

export function useStudentFilter(source) {
  const data = useData()
  const filter = reactive({ search: '', className: '', staffId: '' })
  const students = computed(() => {
    const q = searchKey(filter.search)
    return (source?.value ?? data.students).filter((s) =>
      (!filter.className || s.className === filter.className) &&
      (!filter.staffId || s.etutHocaId === filter.staffId || s.dahiliHocaId === filter.staffId) &&
      (!q || searchKey(`${fullName(s)} ${s.studentNo} ${s.className} ${s.yatakhane ?? ''}`).includes(q)))
  })
  return { filter, students }
}
