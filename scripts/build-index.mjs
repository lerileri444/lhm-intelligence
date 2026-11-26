import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const source = fs.readFileSync(path.join(root, 'src/data/documents.ts'), 'utf8')
const blocks = source.split(/\r?\n  \{\r?\n/).slice(1)
const documents = []

for (const block of blocks) {
  const id = block.match(/id: '([^']+)'/)?.[1]
  const title = block.match(/title: '([^']+)'/)?.[1]
  const file = block.match(/file: '([^']+)'/)?.[1]
  if (!id || !title || !file) continue
  const machineIds = [...(block.match(/machineIds: \[([^\]]+)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])
  const filePath = path.join(root, 'public', file)
  if (!fs.existsSync(filePath)) {
    console.warn(`AVISO: PDF não encontrado para ${id}: ${file}`)
    continue
  }

  const data = new Uint8Array(fs.readFileSync(filePath))
  const pdf = await getDocument({ data, password: '', useSystemFonts: true }).promise
  const pages = []
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number)
    const content = await page.getTextContent()
    const text = content.items.map((item) => item.str).join(' ').replace(/\s+/g, ' ').trim().slice(0, 4000)
    if (text.length >= 40) pages.push({ page: number, text })
  }
  documents.push({ id, title, file, machineIds, hasText: pages.length > 0, pages })
  console.log(`${id.padEnd(32)} ${String(pdf.numPages).padStart(4)} p. -> ${String(pages.length).padStart(4)} p. com texto`)
}

const output = path.join(root, 'public/data/manualIndex.json')
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, JSON.stringify({ generatedAt: new Date().toISOString(), documents }))
console.log(`\nÍndice escrito em ${path.relative(root, output)} (${(fs.statSync(output).size / 1024 / 1024).toFixed(2)} MB)`)
