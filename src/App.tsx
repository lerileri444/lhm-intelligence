import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Activity, Bell, BookOpen, Bot, ChevronDown, ChevronRight, Cpu, ExternalLink, Fuel, Gauge, Menu, Mic, MicOff, Search, Send, ShieldAlert, Wrench, X } from 'lucide-react'
import { CraneIllustration } from './components/CraneIllustration'
import { DocumentLibrary } from './components/DocumentLibrary'
import { TechHud, type HudTarget } from './components/TechHud'
import { ServiceLog } from './components/ServiceLog'
import { loadServiceRecords, persistServiceRecords, type ServiceRecord } from './data/serviceRecords'
import { demoEvents, demoFaults, demoSystems, fleet, litronicFaultCodes, machineReadings, manualFindings, panelAlerts } from './data/demoData'
import { answerFromHits, indexedDocumentCount, loadManualIndex, pdfUrl, searchManualIndex, type ManualHit } from './data/manualIndex'
import './styles/interface.css'
import './styles/manualSearch.css'

const navigation = [
  { id: 'overview', label: 'Visão geral', icon: Gauge },
  { id: 'diagnostics', label: 'Diagnóstico', icon: Activity },
  { id: 'components', label: 'Componentes', icon: Cpu },
  { id: 'documents', label: 'Documentação', icon: BookOpen },
  { id: 'maintenance', label: 'Manutenção', icon: Wrench },
] as const
type SectionId = (typeof navigation)[number]['id']
const titles: Record<SectionId, string> = { overview: 'Visão geral', diagnostics: 'Central de diagnóstico', components: 'Componentes do equipamento', documents: 'Biblioteca técnica', maintenance: 'Registro de manutenção' }
type SpeechResultEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> }
type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

type SearchOutcome =
  | { kind: 'loading' }
  | { kind: 'code'; id: string }
  | { kind: 'finding'; id: string }
  | { kind: 'panel-alert'; id: string }
  | { kind: 'index'; hits: ManualHit[] }
  | { kind: 'ambiguous' }
  | { kind: 'not-found' }
  | { kind: 'error'; message: string }

function normalize(value: string): string {
  return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function findPanelAlert(query: string, machineId: string) {
  if (machineId !== 'LHM 03') return undefined
  const normalized = normalize(query)
  return panelAlerts.find((alert) => {
    const plainCode = alert.code.replace(/^0x/i, '')
    return [alert.code, plainCode].some((code) => new RegExp(`(?:^|[^a-z0-9])${code}(?![a-z0-9])`, 'i').test(normalized))
      || alert.terms.some((term) => normalized.includes(normalize(term)))
  })
}

const READ_SERVICE_NOTIFICATIONS_KEY = 'lhm-read-service-notifications-v1'

function loadReadServiceNotificationIds(): string[] {
  try {
    const saved = localStorage.getItem(READ_SERVICE_NOTIFICATIONS_KEY)
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved)
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
    }
    return loadServiceRecords().map((record) => record.id)
  } catch {
    return []
  }
}

function formatNotificationDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(date)
}

async function resolveManualQuestion(query: string, machineId: string): Promise<SearchOutcome> {
  const normalized = normalize(query)
  const panelAlert = findPanelAlert(query, machineId)
  if (panelAlert) return { kind: 'panel-alert', id: panelAlert.id }
  const codeMatch = litronicFaultCodes.find((faultCode) => faultCode.codes.some((code) => {
    const codePattern = code.split('').join('\\s*-?\\s*')
    return new RegExp(`(?:^|[^a-z0-9])${codePattern}(?![a-z0-9])`, 'i').test(normalized)
  }))
  if (codeMatch) return { kind: 'code', id: codeMatch.id }

  const candidates = manualFindings.flatMap((finding) => [finding.title, ...finding.terms].flatMap((term) => {
    const normalizedTerm = normalize(term)
    if (normalized === normalizedTerm) return [{ finding, score: 2000 + normalizedTerm.length }]
    if (normalized.includes(normalizedTerm)) return [{ finding, score: 1000 + normalizedTerm.length }]
    if (normalizedTerm.includes(normalized)) return [{ finding, score: normalized.length }]
    return []
  })).sort((left, right) => right.score - left.score)
  const matchingFindings = new Set(candidates.map((candidate) => candidate.finding.id))
  if (normalized.split(/\s+/).length === 1 && matchingFindings.size > 1) return { kind: 'ambiguous' }
  if (candidates[0]) return { kind: 'finding', id: candidates[0].finding.id }

  try {
    const index = await loadManualIndex()
    const hits = searchManualIndex(index, query, machineId)
    return hits.length ? { kind: 'index', hits } : { kind: 'not-found' }
  } catch {
    return { kind: 'error', message: 'Não foi possível carregar o índice local. Verifique se o aplicativo foi instalado/atualizado e tente novamente.' }
  }
}

function App() {
  const [section, setSection] = useState<SectionId>('overview')
  const [machineId, setMachineId] = useState<string>('LHM 03')
  const [machineMenu, setMachineMenu] = useState(false)
  const [faultId, setFaultId] = useState<string>(demoFaults[0].id)
  const [question, setQuestion] = useState('')
  const [submittedQuestion, setSubmittedQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [manualQuery, setManualQuery] = useState('')
  const [manualResult, setManualResult] = useState<SearchOutcome | null>(null)
  const [resultQuery, setResultQuery] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const searchSeq = useRef(0)
  const chatSeq = useRef(0)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [serviceRecords, setServiceRecords] = useState<ServiceRecord[]>(() => loadServiceRecords())
  const [readServiceNotificationIds, setReadServiceNotificationIds] = useState<string[]>(loadReadServiceNotificationIds)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const pendingServiceRecords = serviceRecords
    .filter((record) => (record.status ?? 'resolved') !== 'resolved')
    .slice()
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
  const notificationRecords = serviceRecords.slice().sort((left, right) => right.createdAt.localeCompare(left.createdAt))
  const unreadNotificationCount = serviceRecords.filter((record) => !readServiceNotificationIds.includes(record.id)).length
  useEffect(() => {
    persistServiceRecords(serviceRecords)
  }, [serviceRecords])
  useEffect(() => {
    try {
      localStorage.setItem(READ_SERVICE_NOTIFICATIONS_KEY, JSON.stringify(readServiceNotificationIds))
    } catch {
      // A notificação continua funcionando durante esta sessão se o armazenamento local estiver cheio.
    }
  }, [readServiceNotificationIds])
  const machine = fleet.find((item) => item.id === machineId) ?? fleet[0]
  const hudTarget: HudTarget | null = (() => {
    if (!manualResult) return null
    if (manualResult.kind === 'panel-alert') {
      const alert = panelAlerts.find((item) => item.id === manualResult.id)
      return alert ? { code: alert.code, identifier: 'TRANSCRITO DO PAINEL', label: alert.title, source: 'Foto enviada pelo usuário' } : null
    }
    if (manualResult.kind === 'code') {
      const code = litronicFaultCodes.find((item) => item.id === manualResult.id)
      return code ? { code: code.id, identifier: code.newIdentifier, label: code.title, source: `PDF p. ${code.pdfPage}` } : null
    }
    if (manualResult.kind === 'index') {
      const hit = manualResult.hits[0]
      const identifier = hit.snippet.match(/S\s*\d(?:[+-][A-Z0-9]+)+/i)?.[0] ?? 'SEM IDENTIFICADOR NO TRECHO'
      return { code: resultQuery.toUpperCase(), identifier, label: hit.documentTitle, source: `PDF p. ${hit.page}` }
    }
    if (manualResult.kind === 'finding') {
      const finding = manualFindings.find((item) => item.id === manualResult.id)
      return finding ? { code: 'MENSAGEM', identifier: 'SEM IDENTIFICADOR', label: finding.title, source: `PDF p. ${finding.pdfPage}` } : null
    }
    return null
  })()
  const currentMachineReadings = machineReadings[machine.id]
  const navigate = (id: SectionId) => { setSection(id); setMobileMenu(false) }
  const toggleNotifications = () => {
    if (notificationsOpen) {
      setNotificationsOpen(false)
      return
    }
    setReadServiceNotificationIds(serviceRecords.map((record) => record.id))
    setNotificationsOpen(true)
  }
  const changeMachine = (id: string) => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null
      recognitionRef.current.stop()
      recognitionRef.current = null
      setIsListening(false)
    }
    searchSeq.current += 1
    setMachineId(id)
    setMachineMenu(false)
    setManualQuery('')
    setManualResult(null)
    setResultQuery('')
    setVoiceStatus('')
  }
  const performSearch = async (rawQuery: string) => {
    const query = rawQuery.trim()
    if (!query) return
    const sequence = ++searchSeq.current
    setManualQuery(query)
    setResultQuery(query)
    setManualResult({ kind: 'loading' })
    const outcome = await resolveManualQuestion(query, machineId)
    if (sequence === searchSeq.current) setManualResult(outcome)
  }
  const searchManual = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void performSearch(manualQuery)
  }
  const ask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const submitted = question.trim()
    if (!submitted) return
    const sequence = ++chatSeq.current
    setSubmittedQuestion(submitted)
    setAnswer('Consultando os trechos indexados dos manuais...')
    setQuestion('')
    const basicReply = basicAssistantReply(submitted)
    if (basicReply) {
      if (sequence === chatSeq.current) setAnswer(basicReply)
      return
    }
    const panelAlert = findPanelAlert(submitted, machineId)
    if (panelAlert) {
      if (sequence === chatSeq.current) setAnswer(`${panelAlert.message} Fonte: foto do painel enviada pelo usuário. Esta é uma transcrição da tela, não uma confirmação da causa nem um procedimento de reparo.`)
      return
    }
    const localAssistant = await askLocalAssistant(submitted, machineId)
    if (sequence !== chatSeq.current) return
    if (localAssistant?.answer) {
      setAnswer(localAssistant.answer)
      return
    }
    const outcome = await resolveManualQuestion(submitted, machineId)
    if (sequence !== chatSeq.current) return
    if (outcome.kind === 'index') setAnswer(answerFromHits(outcome.hits, submitted))
    else if (outcome.kind === 'code') {
      const code = litronicFaultCodes.find((item) => item.id === outcome.id)
      setAnswer(code ? `${code.id} — ${code.title}. ${code.causePt} Fonte: ${code.reference} (PDF p. ${code.pdfPage}). A lista registra causa/identificador, não procedimento de reparo.` : 'Não foi possível recuperar o trecho deste código.')
    } else if (outcome.kind === 'finding') {
      const finding = manualFindings.find((item) => item.id === outcome.id)
      setAnswer(finding ? `${finding.translation} Fonte: ${finding.reference} (PDF p. ${finding.pdfPage}).` : 'Não foi possível recuperar o trecho conferido.')
    } else if (outcome.kind === 'error') setAnswer(outcome.message)
    else if (outcome.kind === 'ambiguous') setAnswer('Busca ampla demais. Inclua o componente ou a mensagem completa do monitor antes de concluir alguma causa.')
    else setAnswer(`Não encontrei “${submitted}” no índice local dos ${indexedDocumentCount} documentos. Isso não quer dizer que o assunto não exista no manual; confira o PDF original antes de decidir.`)
  }
  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop()
      return
    }
    const speechWindow = window as Window & { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor }
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
    if (!Recognition) {
      setVoiceStatus('Ditado por voz indisponível neste navegador. Você pode digitar a descrição.')
      return
    }
    const recognition = new Recognition()
    let recognitionFailed = false
    recognition.lang = 'pt-BR'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript ?? '').join(' ').trim()
      if (transcript) setManualQuery(transcript)
    }
    recognition.onerror = (event) => {
      recognitionFailed = true
      setVoiceStatus(event.error === 'not-allowed' ? 'Microfone bloqueado. Autorize o acesso no navegador ou digite a descrição.' : 'Não foi possível reconhecer a fala. Tente novamente ou digite a descrição.')
      setIsListening(false)
      recognitionRef.current = null
    }
    recognition.onend = () => {
      setIsListening(false)
      recognitionRef.current = null
      if (!recognitionFailed) setVoiceStatus('Revise o texto reconhecido antes de consultar o manual.')
    }
    recognitionRef.current = recognition
    setVoiceStatus('O navegador está ouvindo. A fala será transcrita para você revisar.')
    setIsListening(true)
    try {
      recognition.start()
    } catch {
      setIsListening(false)
      recognitionRef.current = null
      setVoiceStatus('Não foi possível iniciar o microfone. Tente novamente ou digite a descrição.')
    }
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'sidebar--open' : ''}`}>
      <div className="brand-lockup"><div className="brand-mark">L<i /></div><div><div className="brand-name">LIEBHERR <span>INTELLIGENCE</span></div><div className="brand-caption">PORT EQUIPMENT SYSTEMS</div></div><button className="icon-button sidebar-close" aria-label="Fechar navegação" onClick={() => setMobileMenu(false)}><X size={17} /></button></div>
      <div className="site-select"><div className="site-icon"><i className="live-dot" /></div><div className="site-copy"><span className="eyebrow">LOCAL DE OPERAÇÃO</span><strong>Terminal de demonstração</strong></div><ChevronDown size={15} /></div>
      <div className="nav-label">ESPAÇO DE TRABALHO</div>
      <nav className="primary-nav" aria-label="Navegação principal">{navigation.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${section === id ? 'nav-item--active' : ''}`} onClick={() => navigate(id)}><Icon size={17} /><span>{label}</span>{id === 'diagnostics' && <b>{demoFaults.length.toString().padStart(2, '0')}</b>}{id === 'maintenance' && pendingServiceRecords.length > 0 && <b>{pendingServiceRecords.length.toString().padStart(2, '0')}</b>}</button>)}</nav>
      <div className="sidebar-divider" /><div className="nav-label sidebar-task-label">TAREFAS A EXECUTAR <b>{pendingServiceRecords.length.toString().padStart(2, '0')}</b></div>
      <div className="sidebar-task-list">{pendingServiceRecords.length ? pendingServiceRecords.map((record) => <button type="button" className="sidebar-task" key={record.id} onClick={() => navigate('maintenance')} title="Abrir ordens de manutenção"><strong>{record.subject || record.description}</strong>{record.subject && <small className="sidebar-task-description">{record.description}</small>}<span className="sidebar-task-location">{record.machineId} · {record.sector}</span><span className="sidebar-task-assignee"><i />{record.assignedTo || 'Sem pessoa designada'}</span>{record.status === 'in_progress' && <small>EM EXECUÇÃO</small>}</button>) : <p className="sidebar-task-empty">Nenhuma tarefa pendente.</p>}</div>
      <div className="sidebar-bottom"><button className="nav-item"><Wrench size={17} /><span>Preferências</span></button><button className="nav-item"><BookOpen size={17} /><span>Suporte técnico</span><ChevronRight className="nav-tail" size={14} /></button><div className="profile-row"><div className="avatar">MR</div><div className="profile-copy"><strong>Marcos Ribeiro</strong><span>Engenheiro de manutenção</span></div><ChevronDown size={15} /></div></div>
    </aside>
    {mobileMenu && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMobileMenu(false)} />}

    <main className="main-shell"><header className="topbar"><div className="breadcrumb"><button className="icon-button mobile-menu" aria-label="Abrir navegação" onClick={() => setMobileMenu(true)}><Menu size={19} /></button><span>Operação</span><ChevronRight size={14} /><strong>{titles[section]}</strong></div><div className="topbar-actions"><div className="connection-state"><i className="live-dot" /> SISTEMA LOCAL <i /> <span>DEMONSTRAÇÃO</span></div><button className="icon-button search-button" aria-label="Buscar"><Search size={17} /></button><div className="notification-wrap"><button className={`icon-button notification-button ${unreadNotificationCount ? 'notification-button--unread' : ''}`} aria-label={unreadNotificationCount ? `Notificações, ${unreadNotificationCount} não lidas` : 'Notificações'} aria-expanded={notificationsOpen} onClick={toggleNotifications}><Bell size={17} />{unreadNotificationCount > 0 && <span className="notification-count">{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>}</button>{notificationsOpen && <div className="notification-popover" role="region" aria-label="Notificações de ordens de serviço"><div className="notification-popover-heading"><strong>Ordens emitidas</strong><span>{notificationRecords.length}</span></div>{notificationRecords.length ? <div className="notification-list">{notificationRecords.map((record) => <button className="notification-item" type="button" key={record.id} onClick={() => { setNotificationsOpen(false); navigate('maintenance') }}><span className={`notification-status notification-status--${record.status ?? 'resolved'}`} /><span className="notification-item-copy"><strong>{record.subject || record.description}</strong>{record.subject && <small>{record.description}</small>}<small>{record.machineId}</small><span className="notification-assignee"><i />{record.assignedTo || 'Sem pessoa designada'}</span><small>{record.status === 'resolved' ? 'Concluída' : record.status === 'in_progress' ? 'Em execução' : 'Aberta'}{record.createdAt ? ` · ${formatNotificationDate(record.createdAt)}` : ''}</small></span>{!readServiceNotificationIds.includes(record.id) && <i className="notification-unread-dot" />}</button>)}</div> : <p className="notification-empty">Nenhuma ordem emitida ainda.</p>}</div>}</div><div className="topbar-time"><span>TERMINAL 04</span><strong>14:32:08</strong></div></div></header>
      <div className="page-content"><section className="page-heading"><div><div className="overline"><i /> CENTRO DE INTELIGÊNCIA OPERACIONAL</div><h1>{titles[section]}</h1><p>Consulta de falhas <span>/</span> Manuais técnicos Liebherr</p></div><div className="heading-actions"><span className="demo-chip"><i /> BUSCA DE DEMONSTRAÇÃO</span><button className="outline-button" onClick={() => navigate('documents')}><BookOpen size={15} /> Biblioteca técnica</button></div></section>
      {section === 'overview' && <section className="manual-search-panel panel">
        <div className="manual-search-heading">
          <div className="manual-search-emblem"><Search size={20} /></div>
          <div>
            <span className="panel-kicker">CONSULTA LOCAL <i className="manual-status-dot" /> {machine.id} / {machine.model}{machine.serialNumber && ` · SÉRIE ${machine.serialNumber}`}</span>
            <h2>CONSULTAR ERRO</h2>
            <p>Digite um código ou descreva o sintoma para consultar os manuais técnicos.</p>
          </div>
        </div>
        <form className="manual-search-form" onSubmit={searchManual}>
          <Search size={17} />
          <input value={manualQuery} onChange={(event) => setManualQuery(event.target.value)} placeholder="Ex.: E553, pressão do óleo, parada de emergência..." aria-label="Descreva a falha ou mensagem do monitor" />
          <button className={`voice-button ${isListening ? 'voice-button--active' : ''}`} type="button" onClick={toggleVoiceInput} aria-label={isListening ? 'Parar ditado por voz' : 'Ditar descrição por voz'} title="Ditado em português; revise a transcrição antes da busca">{isListening ? <MicOff size={16} /> : <Mic size={16} />}</button>
          <button type="submit" disabled={!manualQuery.trim()}>Buscar falha <ChevronRight size={15} /></button>
        </form>
        {voiceStatus && <p className="voice-status" role="status">{voiceStatus}</p>}
        <div className="manual-search-foot">
          <span>EXEMPLOS</span>
          {['E553', 'E555', 'E563', 'pressão do óleo', 'bateria fraca', 'parada de emergência'].map((term) => <button key={term} onClick={() => void performSearch(term)}>{term}</button>)}
        </div>
        {manualResult && <p className="result-scope">ESCOPO: {machine.id} / {machine.model} · trechos podem ter sido escritos para outra série ou configuração. Confirme a placa do equipamento antes de usar.</p>}
        {manualResult && <ManualSearchResult outcome={manualResult} query={resultQuery} onOpenLibrary={() => navigate('documents')} />}
      </section>}
      {section === 'overview' ? <div className="dashboard-grid">
        <section className="panel equipment-panel"><div className="panel-heading equipment-heading"><div><div className="panel-kicker">VISUALIZAÇÃO DO EQUIPAMENTO <span className="demo-outline">ILUSTRATIVO</span></div><h2>{machine.id}<small> / {machine.model}{machine.serialNumber && ` · SÉRIE ${machine.serialNumber}`}</small></h2></div><div className="model-selector-wrap"><button className="model-selector" onClick={() => setMachineMenu(!machineMenu)} aria-expanded={machineMenu}>{machineId}<ChevronDown size={14} /></button>{machineMenu && <div className="model-menu">{fleet.map((item) => <button key={item.id} onClick={() => changeMachine(item.id)}>{item.id}<small>{item.model}{item.serialNumber && ` · SÉRIE ${item.serialNumber}`}</small>{machineId === item.id && <span>✓</span>}</button>)}</div>}</div></div>
          {machine.id.startsWith('LHM') && <div className="machine-reading-strip" aria-label={`Leituras de ${machine.id}`}><div className="machine-reading"><Gauge size={15} /><div><span>HORÍMETRO</span><strong className={!currentMachineReadings?.hourmeter ? 'machine-reading-empty' : ''}>{currentMachineReadings?.hourmeter ? <>{currentMachineReadings.hourmeter} <small>h</small></> : 'SEM LEITURA'}</strong></div></div><div className="machine-reading"><Fuel size={15} /><div><span>COMBUSTÍVEL</span><strong className={!currentMachineReadings?.fuel ? 'machine-reading-empty' : ''}>{currentMachineReadings?.fuel ?? 'SEM LEITURA'}</strong></div></div></div>}
            <div className="model-stage"><div className="stage-coordinate coordinate-top">{machine.id} <i /> REFERÊNCIA VISUAL</div><div className="stage-coordinate coordinate-bottom">VIEW 01 <i /> 3D MODEL PENDING</div><div className="stage-grid" /><div className="stage-scanline" /><CraneIllustration machineId={machine.id} /><TechHud machineId={machine.id} target={hudTarget} documentCount={indexedDocumentCount} /><div className="stage-corner stage-corner--tl" /><div className="stage-corner stage-corner--tr" /><div className="stage-corner stage-corner--bl" /><div className="stage-corner stage-corner--br" /><div className="layer-tag"><i />{machine.id === 'LHM 03' ? 'RENDER DE REFERÊNCIA · LHM 550' : 'VISUAL PENDENTE'}</div></div>
          <div className="stage-footer"><span><i /> {machine.id === 'LHM 03' ? 'Render de referência · arquivo 3D ainda não integrado' : `Aguardando render do ${machine.model}`} <b>·</b> sem localização de componentes</span><button className="text-button" onClick={() => navigate('components')}>Explorar componentes <ChevronRight size={14} /></button></div></section>

        <aside className="diagnostic-column"><section className="panel system-panel"><PanelHeading kicker="ESTADO DOS SISTEMAS" title="Monitoramento" /><div className="system-list">{demoSystems.map((system) => <div className="system-row" key={system.name}><i className={`system-indicator system-indicator--${system.state}`} /><span>{system.name}</span><b className={`system-state system-state--${system.state}`}>{system.status}</b><small>{system.value}</small></div>)}</div><button className="panel-link" onClick={() => navigate('diagnostics')}>Ver todos os sistemas <ChevronRight size={14} /></button></section>
          <section className="panel alerts-panel"><div className="panel-heading compact-heading"><div><div className="panel-kicker">TRIAGEM <span className="alert-count">{demoFaults.length.toString().padStart(2, '0')}</span></div><h2>Alertas ativos</h2></div><button className="text-button" onClick={() => navigate('diagnostics')}>Ver todos</button></div><div className="fault-list">{demoFaults.map((item) => <button key={item.id} className={`fault-card ${faultId === item.id ? 'fault-card--selected' : ''}`} onClick={() => setFaultId(item.id)}><i className={`fault-severity fault-severity--${item.severity}`} /><span className="fault-content"><span className="fault-code">{item.code}<small>{item.time}</small></span><strong>{item.title}</strong><small>{item.description}</small></span><ChevronRight size={15} /></button>)}</div><div className="caution-note"><ShieldAlert size={14} /><span>Códigos indicam sintomas, não confirmam falha em componente.</span></div></section></aside>

        <section className="panel assistant-panel"><div className="assistant-top"><div className="assistant-icon"><Bot size={17} /></div><div className="assistant-title"><h2>Assistente técnico</h2><span><i /> BUSCA LOCAL NOS MANUAIS</span></div><button className="icon-button small-icon" aria-label="Assistente de demonstração"><Bot size={15} /></button></div><div className="assistant-message"><div className="assistant-avatar"><Bot size={15} /></div><div><span className="message-meta">LIA <i /> AGORA</span><p>Pergunte sobre um código ou sintoma. Respondo só com trechos encontrados nos manuais indexados, citando documento e página; não interpreto nem indico reparo sem fonte.</p></div></div>{submittedQuestion && <div className="assistant-message"><div className="assistant-avatar user-avatar">MR</div><div><span className="message-meta message-meta--orange">VOCÊ</span><p>{submittedQuestion}</p></div></div>}{answer && <div className="assistant-message"><div className="assistant-avatar"><Bot size={15} /></div><div><span className="message-meta">LIA <i /> TRECHO DO MANUAL</span><p className="assistant-answer">{answer}</p></div></div>}<div className="suggestion-row"><button onClick={() => void performSearch('E553')}>Buscar E553 <span>↗</span></button><button onClick={() => navigate('documents')}>Ver documentação <span>↗</span></button></div><form className="assistant-input" onSubmit={ask}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ex.: o que significa E553?" aria-label="Pergunte ao assistente"/><button type="submit" aria-label="Enviar mensagem" disabled={!question.trim()}><Send size={15} /></button></form></section>

        <section className="panel events-panel"><div className="panel-heading events-heading"><div><div className="panel-kicker">REGISTRO OPERACIONAL <span className="live-label">● AO VIVO</span></div><h2>Eventos recentes</h2></div><button className="text-button" onClick={() => navigate('maintenance')}>Abrir histórico <ChevronRight size={14} /></button></div><div className="events-table-wrap"><table className="events-table"><thead><tr><th>HORÁRIO</th><th>TIPO</th><th>EVENTO</th><th>ORIGEM</th><th>ESTADO</th></tr></thead><tbody>{demoEvents.map((event) => <tr key={event.time}><td className="event-time">{event.time}</td><td><span className={`event-type event-type--${event.kind}`}>{event.kind === 'alert' ? 'ALERTA' : event.kind === 'service' ? 'SERVIÇO' : 'SISTEMA'}</span></td><td className="event-title">{event.title}</td><td className="event-source">{event.source}</td><td><span className={`event-status event-status--${event.status}`}>{event.status === 'open' ? 'Em análise' : event.status === 'done' ? 'Concluído' : 'Informativo'}</span></td></tr>)}</tbody></table></div></section>
      </div> : section === 'documents' ? <DocumentLibrary machineId={machine.id} /> : section === 'maintenance' ? <ServiceLog records={serviceRecords} onAdd={(record) => setServiceRecords((current) => [...current, record])} onUpdate={(record) => setServiceRecords((current) => current.map((item) => item.id === record.id ? record : item))} onDelete={(id) => setServiceRecords((current) => current.filter((item) => item.id !== id))} /> : <SectionWorkspace section={section} model={`${machine.id} / ${machine.model}`} onBack={() => navigate('overview')} />}
      <footer className="page-footer"><span><i /> AMBIENTE DE DEMONSTRAÇÃO <b /> NENHUM DADO REAL DO EQUIPAMENTO</span><span>LI / OPS CONSOLE <b /> V 0.1.0</span></footer></div>
    </main>
  </div>
}

function ManualSearchResult({ outcome, query, onOpenLibrary }: { outcome: SearchOutcome; query: string; onOpenLibrary: () => void }) {
  if (outcome.kind === 'loading') return <div className="manual-result manual-result--loading" role="status"><div className="manual-result-icon"><Search size={16} /></div><div className="manual-result-content"><div className="result-kicker">CONSULTANDO O ÍNDICE LOCAL</div><h3>Lendo os trechos extraídos dos manuais...</h3></div><span className="result-status">AGUARDE</span></div>

  const codeResult = outcome.kind === 'code' ? litronicFaultCodes.find((faultCode) => faultCode.id === outcome.id) : undefined
  if (codeResult) return <div className="manual-result manual-result--user-code"><div className="manual-result-icon"><BookOpen size={16} /></div><div className="manual-result-content"><div className="result-kicker">CÓDIGO LITRONIC · CAUSA NA LISTA DE DIAGNÓSTICO</div><h3>{codeResult.id} — {codeResult.title}</h3><div className="result-block"><span>CAUSA / DESCRIÇÃO</span><p>{codeResult.causePt}</p></div><div className="result-block"><span>IDENTIFICADORES DO SISTEMA</span><p>Novo: {codeResult.newIdentifier} · Anterior: {codeResult.oldIdentifier}</p></div><div className="result-block result-block--solution-pending"><span>POSSÍVEL SOLUÇÃO</span><p>Esta lista não descreve procedimento de reparo para este código. Ela registra a ocorrência e a causa indicada; o procedimento precisa ser consultado em documentação de manutenção aplicável.</p></div><div className="result-caution"><ShieldAlert size={14} /><span>Edição de 24/04/2013; a própria lista informa que é atualizada continuamente. Confirme se esta edição corresponde à versão/configuração Litronic da máquina. A causa listada não confirma, sozinha, qual peça está defeituosa.</span></div><div className="result-citation"><BookOpen size={13} /><span>{codeResult.reference}</span><b>PDF p. {codeResult.pdfPage}</b><a href={`/manuals/litronic-diagnoseliste-04-2013-de.pdf#page=${codeResult.pdfPage}`} target="_blank" rel="noreferrer">Abrir PDF</a><button type="button" onClick={onOpenLibrary}>Biblioteca</button></div></div><span className="result-status">LISTA LITRONIC</span></div>

  const panelAlert = outcome.kind === 'panel-alert' ? panelAlerts.find((item) => item.id === outcome.id) : undefined
  if (panelAlert) return <div className="manual-result manual-result--user-code"><div className="manual-result-icon"><ShieldAlert size={16} /></div><div className="manual-result-content"><div className="result-kicker">MENSAGEM TRANSCRITA · PAINEL DO LHM 550</div><h3>{panelAlert.code} — {panelAlert.title}</h3><div className="result-block"><span>TEXTO EXIBIDO NO PAINEL</span><p>{panelAlert.message}</p></div><div className="result-caution"><ShieldAlert size={14} /><span>Fonte: foto do painel enviada pelo usuário. A transcrição não confirma a causa e não inclui procedimento de reparo. Confirme a mensagem e consulte documentação aplicável à série e configuração do equipamento.</span></div></div><span className="result-status">FOTO DO PAINEL</span></div>

  const finding = outcome.kind === 'finding' ? manualFindings.find((item) => item.id === outcome.id) : undefined
  if (finding) return <div className="manual-result"><div className="manual-result-icon"><BookOpen size={16} /></div><div className="manual-result-content"><div className="result-kicker">TRECHO ENCONTRADO NO DOCUMENTO</div><h3>{finding.title}</h3><div className="result-block"><span>INFORMAÇÃO EM PORTUGUÊS</span><p>{finding.translation}</p></div><div className="result-block result-block--action"><span>AÇÃO REGISTRADA NESTA ENTRADA</span><p>{finding.documentedAction}</p></div><div className="result-caution"><ShieldAlert size={14} /><span>{finding.caution}</span></div><div className="result-citation"><BookOpen size={13} /><span>{finding.reference}</span><b>PDF p. {finding.pdfPage}</b></div></div><span className="result-status">NO DOCUMENTO</span></div>

  if (outcome.kind === 'index') return <div className="manual-result manual-result--index"><div className="manual-result-icon"><BookOpen size={16} /></div><div className="manual-result-content"><div className="result-kicker">BUSCA NOS PDFs · {outcome.hits.length} RESULTADO(S)</div><h3>Encontramos referência para “{query}”</h3><div className="index-hit-list">{outcome.hits.map((hit) => <div className="index-hit" key={`${hit.documentId}-${hit.page}`}><div className="index-hit-heading"><strong>{hit.documentTitle}</strong><span>PDF p. {hit.page}</span></div><p>Trecho técnico localizado neste documento. Abra o PDF na página indicada para ler o conteúdo original e confirmar o contexto.</p><div className="index-hit-foot"><span className="index-hit-terms">Consulta em português · página indicada</span><a href={pdfUrl(hit)} target="_blank" rel="noreferrer">Abrir PDF na página <ExternalLink size={11} /></a></div></div>)}</div><div className="result-caution"><ShieldAlert size={14} /><span>O resultado aponta onde o assunto aparece no documento; não é tradução automática nem confirmação de diagnóstico. Leia o contexto no PDF antes de agir.</span></div></div><span className="result-status">ÍNDICE LOCAL</span></div>

  if (outcome.kind === 'error') return <div className="manual-result manual-result--empty" role="status"><div className="manual-result-icon"><Search size={16} /></div><div><span className="result-kicker">ÍNDICE INDISPONÍVEL</span><h3>Não foi possível consultar os manuais agora.</h3><p>{outcome.message}</p></div><span className="result-status">ERRO LOCAL</span></div>
  if (outcome.kind === 'ambiguous') return <div className="manual-result manual-result--empty" role="status"><div className="manual-result-icon"><Search size={16} /></div><div><span className="result-kicker">BUSCA AMPLA DEMAIS</span><h3>Encontrei mais de uma falha possível para “{query}”.</h3><p>Inclua mais detalhes, como o componente ou a mensagem completa do monitor. Por exemplo: “pressão do óleo do motor” ou “transdutor de pressão”.</p></div><span className="result-status">REFINE A BUSCA</span></div>
  return <div className="manual-result manual-result--empty"><div className="manual-result-icon"><Search size={16} /></div><div><span className="result-kicker">NENHUMA CORRESPONDÊNCIA CONFIÁVEL</span><h3>Não encontrei “{query}” nos documentos indexados.</h3><p>Isso não significa que a falha não esteja documentada: a extração de texto pode estar incompleta ou o manual pode usar outra redação. Abra a biblioteca técnica e confira o PDF original. Não conclua uma causa com base nesta ausência.</p></div><span className="result-status">SEM RESULTADO</span></div>
}
function PanelHeading({ kicker, title }: { kicker: string; title: string }) {
  return <div className="panel-heading compact-heading"><div><div className="panel-kicker">{kicker}</div><h2>{title}</h2></div></div>
}

function SectionWorkspace({ section, model, onBack }: { section: Exclude<SectionId, 'overview' | 'documents' | 'maintenance'>; model: string; onBack: () => void }) {
  const entries = {
    diagnostics: { icon: Activity, kicker: 'TRIAGEM · DADOS DE DEMONSTRAÇÃO', heading: 'Alertas para análise', description: 'Exemplos de interface. Não representam falhas reais nem apontam diagnóstico confirmado.', rows: demoFaults.map((item) => `${item.code} · ${item.title} · ${item.description}`) },
    components: { icon: Cpu, kicker: 'CATÁLOGO · PLACEHOLDERS', heading: 'Componentes aguardando documentação', description: 'Localização e códigos de peça só serão adicionados após validação com documentação técnica confiável.', rows: ['Alternador · dados técnicos pendentes', 'Sistema hidráulico · dados técnicos pendentes', 'Sensores e módulos · dados técnicos pendentes'] },
  }
  const content = entries[section]
  const Icon = content.icon
  return <section className="section-workspace panel"><div className="workspace-art"><div className="workspace-ring" /><div className="workspace-icon"><Icon size={25} /></div><span>LI / {model} / 01</span></div><div className="workspace-content"><span className="panel-kicker">{content.kicker}</span><h2>{content.heading}</h2><p>{content.description}</p><div className="workspace-list">{content.rows.map((row, index) => <div key={row}><span>{String(index + 1).padStart(2, '0')}</span><p>{row}</p><small>PENDENTE</small></div>)}</div><button className="outline-button" onClick={onBack}><ChevronRight size={15} /> Voltar à visão geral</button></div></section>
}

function basicAssistantReply(query: string): string | null {
  const text = normalize(query).replace(/[?.!,]/g, '').trim()
  if (/^(oi|ola|e ai|bom dia|boa tarde|boa noite)$/.test(text)) return 'Olá. Posso pesquisar códigos, mensagens do monitor e informações técnicas nos PDFs locais.'
  if (/^(como voce funciona|como funciona|o que voce faz|ajuda|me ajude)$/.test(text)) return 'Digite o código Litronic, o texto exibido no monitor ou descreva o sintoma. Vou mostrar apenas trechos encontrados nos documentos locais e a fonte com página.'
  if (/^(obrigado|valeu|muito obrigado)$/.test(text)) return 'De nada. Informe o código ou sintoma completo antes de usar qualquer orientação.'
  if (/^(qual seu nome|quem e voce|como te chamam)$/.test(text)) return 'Sou a LIA, o assistente técnico local deste console.'
  return null
}

async function askLocalAssistant(question: string, machineId: string): Promise<{ answer: string } | null> {
  try {
    const response = await fetch('http://127.0.0.1:4174/api/answer', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, machineId }),
    })
    if (!response.ok) return null
    return await response.json() as { answer: string }
  } catch {
    return null
  }
}

export default App
