import { technicalDocuments } from './documents'

export type IndexedPage = { page: number; text: string }
export type IndexedDocument = {
  id: string
  title: string
  file: string
  machineIds: string[]
  pages: IndexedPage[]
}
export type ManualIndex = { generatedAt: string; documents: IndexedDocument[] }

export type ManualHit = {
  documentId: string
  documentTitle: string
  file: string
  machineIds: string[]
  page: number
  snippet: string
  matched: string[]
  score: number
}

let pendingIndex: Promise<ManualIndex> | null = null

export const indexedDocumentCount = technicalDocuments.length

export function loadManualIndex(): Promise<ManualIndex> {
  if (!pendingIndex) {
    pendingIndex = fetch(`${import.meta.env.BASE_URL}data/manualIndex.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`Índice indisponível (HTTP ${response.status})`)
        return response.json() as Promise<ManualIndex>
      })
      .catch((error) => {
        pendingIndex = null
        throw error
      })
  }
  return pendingIndex
}

export function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const stopWords = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na', 'nos', 'nas', 'o', 'a', 'os', 'as',
  'com', 'para', 'por', 'um', 'uma', 'uns', 'umas', 'que', 'qual', 'quando', 'ao', 'aos',
  'se', 'sao', 'foi', 'for', 'esta', 'este', 'esses', 'isso', 'me', 'my', 'the', 'of', 'to',
  'and', 'in', 'for', 'is', 'it', 'der', 'die', 'das', 'und', 'im', 'mit',
])

const synonyms: Record<string, string[]> = {
  bateria: ['battery', 'batterie'],
  baterias: ['batteries', 'batterie'],
  tensao: ['voltage', 'spannung'],
  voltagem: ['voltage', 'spannung'],
  oleo: ['oil', 'ol'],
  pressao: ['pressure', 'druck'],
  motor: ['engine', 'motor', 'diesel'],
  erro: ['error', 'fehler', 'storung', 'fault'],
  falha: ['fault', 'fehler', 'storung', 'error'],
  falhas: ['faults', 'fehler', 'storungen'],
  emergencia: ['emergency', 'not'],
  parada: ['stop', 'aus'],
  contator: ['contactor', 'schutzschalter', 'hauptschutz'],
  disjuntor: ['circuit breaker', 'sicherungsautomat', 'motorschutzschalter'],
  isolamento: ['insulation', 'isolationsfehler', 'isolation'],
  fase: ['phase', 'phasenfolge'],
  fases: ['phase', 'phasenfolge'],
  temperatura: ['temperature', 'temperatur'],
  transdutor: ['transducer', 'geber', 'sensor'],
  sensor: ['sensor', 'geber', 'transducer'],
  hidraulico: ['hydraulic', 'hydraulik'],
  hidraulica: ['hydraulic', 'hydraulik'],
  freio: ['brake', 'bremse'],
  sobrecarga: ['overload', 'uberlast'],
  carga: ['load', 'last'],
  baixa: ['low', 'niedrig'],
  baixo: ['low', 'niedrig'],
  fraca: ['low', 'weak', 'schwach'],
  fraco: ['low', 'weak', 'schwach'],
  descarregada: ['discharged', 'entladen'],
  descarregado: ['discharged', 'entladen'],
  principal: ['main', 'haupt'],
  alta: ['high', 'hoch'],
  alto: ['high', 'hoch'],
  interruptor: ['switch', 'schalter'],
  capacitor: ['capacitor', 'kondensator'],
  fusivel: ['fuse', 'sicherung'],
  cabo: ['cable', 'kabel'],
  aterramento: ['ground', 'erde'],
  direcao: ['direction', 'richtung'],
  rotacao: ['rotation', 'dreh'],
  bomba: ['pump', 'pumpe'],
  filtro: ['filter', 'filter'],
  vazamento: ['leak', 'undicht'],
  reparo: ['repair', 'reparatur'],
  manutencao: ['maintenance', 'wartung'],
}

function cleanSnippet(text: string, index: number, length: number): string {
  const start = Math.max(0, index - Math.floor(length / 3))
  const end = Math.min(text.length, start + length)
  return text
    .slice(start, end)
    .split('')
    .map((character) => (character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127 ? ' ' : character))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

function digitsFromCode(query: string): string | null {
  const match = query.match(/\b(?:erro|falha|fault|fehler|e)\s*[-:]?\s*(?:e\s*)?[-:]?\s*(\d{3,5})\b/i)
  return match ? match[1].replace(/^0+/, '') || '0' : null
}

function appliesToMachine(document: IndexedDocument, machineId: string): boolean {
  return document.machineIds.includes(machineId)
}

/** Busca em todos os PDFs indexados. Nunca inventa conteúdo: só devolve trechos literais. */
export function searchManualIndex(index: ManualIndex, query: string, machineId: string): ManualHit[] {
  const raw = query.trim()
  if (!raw) return []
  const normalized = normalizeText(raw)
  const code = digitsFromCode(raw)
  const hits: ManualHit[] = []

  for (const document of index.documents) {
    // Códigos E podem estar em qualquer documento da biblioteca: a aplicabilidade é conferida depois.
    if (!code && !appliesToMachine(document, machineId)) continue
    const isCodeSearch = Boolean(code)
    const tokens = normalized.split(' ').filter((token) => token.length > 2 && !stopWords.has(token))
    const terms = [...new Set(tokens.flatMap((token) => [token, ...(synonyms[token] ?? [])]))]

    for (const page of document.pages) {
      const text = page.text
      const lower = text.toLocaleLowerCase('pt-BR')
      let matched: string[] = []
      let score = 0
      let anchor = -1

      if (code) {
        const pattern = new RegExp(`(?:^|[^0-9])0*${code}(?:[^0-9]|$)`)
        const match = pattern.exec(text)
        if (!match) continue
        anchor = match.index + match[0].length
        const after = text.slice(anchor, anchor + 90)
        // Exige linha de tabela (código seguido de identificador); cabeçalhos como "E 965 - 999" não contam.
        const isTableEntry = /^\s*(?:S\d|[A-Z]_\d)/i.test(after)
        if (!isTableEntry) continue
        const context = cleanSnippet(text, anchor, 260)
        const hasIdentifier = /S\s*\d\s*\+|Fehler|Störung|Fehlermeldung|Diagnose|error|fault/i.test(context)
        const hasPrefix = new RegExp(`(?:^|[^a-z0-9])e\\s*0*${code}(?:[^0-9]|$)`, 'i').test(context)
        matched = [`E${code}`]
        score = (isCodeSearch ? 400 : 0) + (hasIdentifier ? 120 : 0) + (hasPrefix ? 80 : 0) + (document.id === 'litronic-diagnoseliste-2013' ? 200 : 0)
      } else {
        if (!terms.length) continue
        for (const term of terms) {
          const position = lower.indexOf(term)
          if (position < 0) continue
          matched.push(term)
          if (anchor < 0) anchor = position
          score += Math.min(term.length, 18)
        }
        const tokenCoverage = tokens.filter((token) =>
          [token, ...(synonyms[token] ?? [])].some((term) => matched.includes(term)),
        ).length
        const minimum = Math.min(tokens.length, Math.max(1, Math.ceil(tokens.length * 0.6)))
        if (tokenCoverage < minimum) continue
        score += tokenCoverage * 25
        if (/\.{6,}/.test(text)) score -= 30
        if (document.id.startsWith('lhm550-v002')) score += 10
      }

      if (anchor < 0) continue
      hits.push({
        documentId: document.id,
        documentTitle: document.title,
        file: document.file,
        machineIds: document.machineIds,
        page: page.page,
        snippet: cleanSnippet(text, anchor, 230),
        matched: [...new Set(matched)].slice(0, 6),
        score,
      })
    }
  }

  return hits.sort((left, right) => right.score - left.score).slice(0, 5)
}

export function answerFromHits(hits: ManualHit[], query: string): string {
  if (!hits.length) {
    return `Não encontrei “${query}” no índice local dos ${indexedDocumentCount} documentos. Isso não quer dizer que o assunto não exista no manual: o texto extraído pode estar incompleto ou a redação pode ser diferente. Abra a biblioteca técnica e confira o PDF original antes de concluir qualquer causa.`
  }
  const top = hits[0]
  const others = hits.length > 1 ? ` Há também referências em ${hits.slice(1, 3).map((hit) => `${hit.documentTitle}, PDF p. ${hit.page}`).join('; ')}.` : ''
  return `Localizei uma referência em ${top.documentTitle} (PDF p. ${top.page}). Abra o documento nessa página para conferir o contexto completo em português ou no idioma original. Não interpretei nem confirmei uma causa ou procedimento; confira modelo, número de série e revisão antes de agir.${others}`
}

export function pdfUrl(hit: ManualHit): string {
  return `${hit.file}#page=${hit.page}`
}
