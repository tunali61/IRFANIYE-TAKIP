import { useData } from '@/stores/data'
import { useUi } from '@/stores/ui'
import { openWhatsApp } from '@/lib/whatsapp'

export function useNotify() {
  const data = useData()
  const ui = useUi()
  return (student, text) => {
    const phone = data.phoneOf(student.id)
    if (!phone) return ui.toast('Bu öğrencinin velisine ait telefon kayıtlı değil. Veliler ekranından ekleyin.', 'error')
    openWhatsApp(phone, `Sayın velimiz,\n\n${text}\n\n${data.settings.institutionName}`)
  }
}
