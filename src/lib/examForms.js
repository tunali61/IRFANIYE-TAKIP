import QRCode from 'qrcode'
import { fullName } from './students'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// Öğrenciye özel karekodlu A4 yatay cevap formu.
export async function printExamForms({ exam, students, institution }) {
  // Açılır pencere engeline takılmamak için pencere, tıklama anında açılır.
  const win = window.open('', '_blank')
  if (!win) throw new Error('popup')
  const column = (s) => `<section><h2>${esc(s.name)}</h2>${Array.from({ length: s.questionCount }, (_, i) => `<p><b>${i + 1}</b>${[...'ABCD'].map((o) => `<i>${o}</i>`).join('')}</p>`).join('')}</section>`
  const pages = await Promise.all(students.map(async (s) => `
    <article><header><div><h1>${esc(exam.title)}</h1><dl><dt>Ad soyad</dt><dd>${esc(fullName(s))}</dd><dt>Sınıf / No</dt><dd>${esc(s.className)} / ${esc(s.studentNo)}</dd><dt>Kurum</dt><dd>${esc(institution)}</dd></dl></div>
    ${await QRCode.toString(`IRF2:${exam.id}:${s.id}`, { type: 'svg', margin: 1, width: 110 })}</header><main>${exam.subjects.map(column).join('')}</main></article>`))
  win.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(exam.title)}</title><style>
    @page{size:A4 landscape;margin:8mm}*{box-sizing:border-box;margin:0}body{font:11px Arial,sans-serif}
    article{break-after:page;height:193mm;display:flex;flex-direction:column}header{display:flex;justify-content:space-between;border:1px solid #555;border-radius:4px;padding:8px 12px;margin-bottom:8px}
    h1{font-size:15px;margin-bottom:6px}dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px}dd{font-weight:700}header svg{width:28mm;height:28mm}
    main{display:flex;gap:10px;flex:1}section{flex:1}h2{font-size:11px;background:#444;color:#fff;padding:4px;text-align:center;border-radius:3px;margin-bottom:4px;print-color-adjust:exact;-webkit-print-color-adjust:exact}
    p{display:flex;align-items:center;justify-content:space-between;height:6.6mm}b{width:18px;text-align:right;font-size:10px}i{width:5mm;height:5mm;border:1px solid #555;border-radius:50%;font-style:normal;font-size:9px;display:grid;place-items:center;color:#666}
  </style></head><body>${pages.join('')}</body></html>`)
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 300)
}
