export function cleanPhone(raw) {
  let d = (raw ?? '').toString().replace(/\D/g, '')
  if (d.startsWith('0090')) d = d.slice(2)
  else if (d.startsWith('0')) d = '9' + d
  else if (d.length === 10 && d.startsWith('5')) d = '90' + d
  return d
}
export function openWhatsApp(phone, text) {
  window.open(`https://api.whatsapp.com/send?phone=${cleanPhone(phone)}&text=${encodeURIComponent(text)}`, '_blank', 'noopener')
}
