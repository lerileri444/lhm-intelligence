import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const host = '127.0.0.1'
const port = Number(process.env.API_PORT || 4174)
const indexPath = path.resolve('public/data/manualIndex.json')

const stopWords = new Set(['o','a','os','as','de','da','do','dos','das','e','em','no','na','um','uma','para','por','qual','como','que','me','diga','sobre'])

function normalize(value) {
  const text = String(value ?? '')
  return text.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[^\w]+/g, ' ').replace(/[\u0300-\u036f]/g, ' ').replace(/\s+/g, ' ').trim()
}

function findContext(index, question, machineId) {
  const questionNorm = normalize(question)
  const tokens = questionNorm.split(' ').filter((term) => term.length > 2 && !stopWords.has(term)).map((term) => term.toLowerCase())
  const candidates = []

  for (const document of index.documents) {
    if (!document.machineIds.includes(machineId) && !questionNorm.match(/\b(e\s*)?\d{3,5}\b/i)) continue
    for (const page of document.pages) {
      const pageNorm = normalize(page.text)
      let score = 0
      let firstIndex = -1
      for (const token of tokens) {
        const found = pageNorm.indexOf(token)
        if (found >= 0) {
          score += Math.min(token.length, 12)
          if (firstIndex < 0) firstIndex = found
        }
      }
      if (score > 0) {
        const start = Math.max(0, firstIndex - 500)
        const end = Math.min(page.text.length, firstIndex + 1400)
        candidates.push({ document, page: page.page, text: page.text.slice(start, end).replace(/\s+/g, ' ').trim(), score })
      }
    }
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, 7)
}

async function ollamaAnswer(question, machineId, context) {
  const prompt = `Você é um assistente técnico de manutenção portuária Liebherr. Responda em português brasileiro usando somente os trechos fornecidos. Não invente causas, peças, procedimentos ou valores. Se os trechos não forem suficientes, diga exatamente o que falta verificar. Não use inglês ou alemão na resposta. Preserve nomes técnicos, códigos e identificadores. Termine citando o documento e a página em formato "Fonte: título — PDF p. X".

Equipamento selecionado: ${machineId}
Pergunta: ${question}

Trechos oficiais:
${context.map((item, index) => `[${index + 1}] ${item.document.title} — PDF p. ${item.page}\n${item.text}`).join('\n\n')}`

  const response = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.OLLAMA_MODEL || 'qwen2.5:3b', prompt, stream: false, options: { temperature: 0.15, num_predict: 500 } }),
  })
  if (!response.ok) throw new Error(`Ollama HTTP ${response.status}`)
  const result = await response.json()
  return String(result.response || '').trim()
}

const server = createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    response.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type' })
    response.end()
    return
  }

  if (request.method === 'POST' && request.url === '/api/answer') {
    try {
      const chunks = []
      for await (const chunk of request) chunks.push(chunk)
      const rawBody = Buffer.concat(chunks).toString('utf8').trim()
      const body = JSON.parse(rawBody.replace(/^﻿/, ''))
      const question = String(body.question || '').trim()
      const machineId = String(body.machineId || 'LHM 03')
      if (!question) throw new Error('Pergunta vazia')

      const index = JSON.parse(await readFile(indexPath, 'utf8'))
      const context = findContext(index, question, machineId)
      if (!context.length) {
        response.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
        response.end(JSON.stringify({ answer: 'Não encontrei contexto suficiente nos PDFs indexados para esta pergunta. Informe o código exato, a mensagem completa do monitor ou o componente envolvido, e verifique o documento original.', sources: [] }))
        return
      }

      const answer = await ollamaAnswer(question, machineId, context)
      response.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
      response.end(JSON.stringify({
        answer,
        sources: [...new Map(context.slice(0, 5).map((item) => [`${item.document.id}-${item.page}`, { documentId: item.document.id, title: item.document.title, page: item.page, file: item.document.file }])).values()],
      }))
    } catch (error) {
      response.writeHead(503, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
      response.end(JSON.stringify({ answer: `Falha técnica do backend local: ${error instanceof Error ? error.message : String(error)}`, sources: [] }))
    }
    return
  }

  response.writeHead(404, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
  response.end(JSON.stringify({ error: 'Not found' }))
})

server.listen(port, host, () => console.log(`IA local ouvindo em http://${host}:${port}`))
