// One-page PDF data sheet built in the browser from the article record. No library, Helvetica only.
const WIN_ANSI = { '–': 0x96, '—': 0x97, '’': 0x92, '“': 0x93, '”': 0x94 }
const encode = (s) =>
  [...String(s)]
    .map((ch) => {
      const code = WIN_ANSI[ch] ?? ch.charCodeAt(0)
      const c = code < 256 ? String.fromCharCode(code) : '?'
      return '()\\'.includes(c) ? `\\${c}` : c
    })
    .join('')

export function downloadDatasheet({ sku, title, sections, note }) {
  let y = 790
  const out = []
  const text = (s, x, size, bold, color = '0.16 0.16 0.16') =>
    out.push(`BT /F${bold ? 2 : 1} ${size} Tf ${color} rg ${x} ${y} Td (${encode(s)}) Tj ET`)
  const blue = '0.004 0.271 0.557'
  const rule = (color = '0.9 0.9 0.9', h = 0.7) => out.push(`${color} rg 48 ${y - 7} 499 ${h} re f`)

  text('SAP Parts', 48, 22, true, blue)
  y -= 16
  text('Mechanical Seals - Article data sheet', 48, 10)
  y -= 6
  rule('0.976 0.765 0.004', 2.5)
  y -= 34
  text(title, 48, 13, true)
  y -= 18
  text(`Article no. ${sku}`, 48, 10)
  for (const [heading, rows] of sections) {
    y -= 34
    text(heading, 48, 12, true, blue)
    rule()
    for (const [k, v] of rows) {
      y -= 20
      text(k, 48, 10)
      text(v, 250, 10, true)
      rule()
    }
  }
  y -= 34
  for (const line of note) {
    text(line, 48, 8.5, false, '0.39 0.39 0.39')
    y -= 12
  }

  const stream = out.join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((body, i) => {
    const at = pdf.length
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
    return at
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`

  const url = URL.createObjectURL(new Blob([Uint8Array.from(pdf, (c) => c.charCodeAt(0))], { type: 'application/pdf' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${sku}.pdf` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
