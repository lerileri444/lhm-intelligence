import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Camera, CheckCircle2, Download, HardDrive, Pencil, Play, Plus, Trash2, Wrench, X } from 'lucide-react'
import { maintenanceEquipment, serviceSectors, serviceWorkTypes, type ServiceRecord, type ServiceStatus } from '../data/serviceRecords'
import './ServiceLog.css'

const MAX_PHOTO_BYTES = 700_000

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date)
}

function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Não foi possível ler a foto.'))
    reader.readAsDataURL(file)
  })
}

export function ServiceLog({ records, onAdd, onUpdate, onDelete }: {
  records: ServiceRecord[]
  onAdd: (record: ServiceRecord) => void
  onUpdate: (record: ServiceRecord) => void
  onDelete: (id: string) => void
}) {
  const [sector, setSector] = useState('')
  const [otherSector, setOtherSector] = useState('')
  const [workType, setWorkType] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal')
  const [photoName, setPhotoName] = useState('')
  const [photoData, setPhotoData] = useState<string | undefined>()
  const [status, setStatus] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [createdOrder, setCreatedOrder] = useState<ServiceRecord | null>(null)
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null)
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null)
  const [completionById, setCompletionById] = useState<Record<string, string>>({})
  const [completionPhotoById, setCompletionPhotoById] = useState<Record<string, string>>({})
  const [equipmentKind, setEquipmentKind] = useState<'LHM' | 'FH' | 'GH' | 'other'>('LHM')
  const [equipmentNumber, setEquipmentNumber] = useState('')
  const [otherEquipment, setOtherEquipment] = useState('')
  const selectedSector = sector === 'Outro' ? otherSector.trim() : sector
  const equipment = equipmentKind === 'other' ? otherEquipment.trim() : equipmentNumber ? `${equipmentKind} ${equipmentNumber}` : ''
  const equipmentNumbers = maintenanceEquipment.filter((item) => item.startsWith(`${equipmentKind} `)).map((item) => item.slice(equipmentKind.length + 1))

  const visibleRecords = records.slice().sort((left, right) => right.createdAt.localeCompare(left.createdAt))

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setPhotoName(file.name)
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoData(undefined)
      setStatus('Foto grande: apenas o nome foi anexado. Use uma foto menor para guardar a imagem no tablet.')
      return
    }
    try {
      setPhotoData(await readPhoto(file))
      setStatus('Foto anexada a este registro.')
    } catch {
      setPhotoData(undefined)
      setStatus('Não foi possível ler a foto; o nome foi anexado.')
    }
  }

  async function handleCompletionPhoto(recordId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > MAX_PHOTO_BYTES) {
      setCompletionPhotoById((current) => ({ ...current, [recordId]: '' }))
      setStatus('Foto grande: use uma imagem menor para anexar a evidência.')
      return
    }
    try {
      const photo = await readPhoto(file)
      setCompletionPhotoById((current) => ({ ...current, [recordId]: photo }))
    } catch {
      setStatus('Não foi possível anexar esta foto.')
    }
  }

  function resetForm() {
    setSector(''); setOtherSector(''); setWorkType(''); setSubject(''); setDescription(''); setAssignedTo(''); setPriority('normal'); setPhotoName(''); setPhotoData(undefined); setEquipmentKind('LHM'); setEquipmentNumber(''); setOtherEquipment(''); setStatus('')
  }

  function startEdit(record: ServiceRecord) {
    const knownEquipmentKind = (['LHM', 'FH', 'GH'] as const).find((kind) => record.machineId.startsWith(`${kind} `))
    setEquipmentKind(knownEquipmentKind ?? 'other')
    setEquipmentNumber(knownEquipmentKind ? record.machineId.slice(knownEquipmentKind.length).trim() : '')
    setOtherEquipment(knownEquipmentKind ? '' : record.machineId)
    if (serviceSectors.includes(record.sector as (typeof serviceSectors)[number]) && record.sector !== 'Outro') {
      setSector(record.sector)
      setOtherSector('')
    } else {
      setSector('Outro')
      setOtherSector(record.sector === 'Outro' ? '' : record.sector)
    }
    setWorkType(record.workType ?? '')
    setSubject(record.subject ?? '')
    setDescription(record.description)
    setAssignedTo(record.assignedTo ?? '')
    setPriority(record.priority ?? 'normal')
    setPhotoName(record.photoName ?? '')
    setPhotoData(record.photoData)
    setStatus('')
    setDeleteConfirmationId(null)
    setEditingRecordId(record.id)
    setIsFormOpen(true)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedSector || !workType || !equipment || !subject.trim() || !description.trim() || !assignedTo.trim()) {
      setStatus('Preencha o aparelho, setor, tipo de serviço, assunto, descrição e nome do técnico designado.')
      return
    }
    const now = new Date().toISOString()
    if (editingRecordId) {
      const record = records.find((item) => item.id === editingRecordId)
      if (!record) {
        setStatus('Esta ordem não foi encontrada. Atualize a lista e tente novamente.')
        return
      }
      onUpdate({
        ...record,
        machineId: equipment,
        sector: selectedSector,
        workType,
        code: workType.trim().toUpperCase(),
        subject: subject.trim(),
        description: description.trim(),
        assignedTo: assignedTo.trim().toUpperCase(),
        priority,
        photoName: photoData ? photoName : record.photoName,
        photoData: photoData ?? record.photoData,
      })
      setStatus('Alterações salvas na ordem.')
      return
    }
    const newRecord: ServiceRecord = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      machineId: equipment,
      sector: selectedSector,
      workType: workType || 'Não informado',
      code: workType.trim().toUpperCase(),
      subject: subject.trim(),
      description: description.trim(),
      part: '',
      operator: assignedTo.trim().toUpperCase(),
      requester: 'Karisson',
      assignedTo: assignedTo.trim().toUpperCase(),
      priority,
      status: 'open',
      date: now,
      photoName: photoName || undefined,
      photoData,
      createdAt: now,
    }
    onAdd(newRecord)
    setCreatedOrder(newRecord)
    setIsFormOpen(false)
    resetForm()
  }

  function toggleOrderForm() {
    if (isFormOpen) {
      setIsFormOpen(false)
      if (editingRecordId) {
        setEditingRecordId(null)
        resetForm()
      }
      return
    }
    setIsFormOpen(true)
  }

  function updateStatus(record: ServiceRecord, nextStatus: ServiceStatus) {
    onUpdate({ ...record, status: nextStatus, completionDate: nextStatus === 'resolved' ? new Date().toISOString() : record.completionDate })
  }

  function resolveRecord(record: ServiceRecord) {
    const completionDescription = completionById[record.id]?.trim()
    if (!completionDescription) {
      setStatus('Descreva o que foi feito antes de concluir a ordem.')
      return
    }
    onUpdate({
      ...record,
      status: 'resolved',
      completionDescription,
      completionDate: new Date().toISOString(),
      completionPhotoData: completionPhotoById[record.id] || undefined,
      operator: record.assignedTo || record.operator,
    })
    setCompletionById((current) => ({ ...current, [record.id]: '' }))
    setCompletionPhotoById((current) => ({ ...current, [record.id]: '' }))
    setStatus('Serviço concluído e registrado.')
  }

  function exportRecords() {
    const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ordens-servico-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const statusLabel: Record<ServiceStatus, string> = { open: 'ABERTA', in_progress: 'EM EXECUÇÃO', resolved: 'RESOLVIDA' }

  return <section className="service-log">
    <div className="service-summary panel">
      <div className="service-summary-icon"><Wrench size={20} /></div>
      <div className="service-summary-copy"><span className="panel-kicker">ORDENS DE SERVIÇO <i className="service-local-badge">LOCAL</i></span><h2>Manutenção por equipamento</h2></div>
      <div className="service-summary-tools">
        <div className="service-count"><strong>{records.length.toString().padStart(2, '0')}</strong><span>ORDENS</span></div>
        <button className="service-new-order" type="button" aria-expanded={isFormOpen} onClick={toggleOrderForm}><span>{isFormOpen ? <X size={16} /> : <Plus size={17} />}</span>{isFormOpen ? 'Fechar' : 'Nova ordem'}</button>
        <button className="outline-button service-export-button" onClick={exportRecords} disabled={!records.length} title="Exportar ordens em JSON"><Download size={15} /><span>Exportar</span></button>
      </div>
    </div>

    <div className={`service-layout ${isFormOpen ? 'service-layout--form-open' : 'service-layout--form-closed'}`}>
      <form className="service-form panel" hidden={!isFormOpen} onSubmit={submit}>
        <div className="service-form-heading">{editingRecordId ? <Pencil size={15} /> : <Plus size={15} />}<strong>{editingRecordId ? 'EDITAR ORDEM' : 'NOVA ORDEM'}</strong><span>EMITIDA POR KARISSON</span></div>
        <div className="service-equipment-picker"><span>APARELHO *</span><div className="service-equipment-types" role="group" aria-label="Tipo de aparelho">{(['LHM', 'FH', 'GH', 'other'] as const).map((kind) => <button key={kind} type="button" title={kind === 'GH' ? 'Gerador' : undefined} className={equipmentKind === kind ? 'service-equipment-type service-equipment-type--selected' : 'service-equipment-type'} aria-pressed={equipmentKind === kind} onClick={() => { setEquipmentKind(kind); setEquipmentNumber('') }}>{kind === 'other' ? 'Outro' : kind}</button>)}</div>
          {equipmentKind === 'other' ? <input className="service-other-equipment" value={otherEquipment} onChange={(event) => setOtherEquipment(event.target.value)} placeholder="Digite o nome ou número do aparelho" aria-label="Nome ou número do aparelho" /> : <div className="service-equipment-numbers" role="group" aria-label={`Número do aparelho ${equipmentKind}`}>{equipmentNumbers.map((number) => <button key={number} type="button" className={equipmentNumber === number ? 'service-equipment-number service-equipment-number--selected' : 'service-equipment-number'} aria-pressed={equipmentNumber === number} onClick={() => setEquipmentNumber(number)}>{number}</button>)}</div>}
        </div>
        <div className="service-sector-picker"><span>SETOR RESPONSÁVEL *</span><div role="group" aria-label="Setor responsável">{serviceSectors.map((item) => <button key={item} type="button" className={sector === item ? 'service-sector-option service-sector-option--selected' : 'service-sector-option'} aria-pressed={sector === item} onClick={() => setSector(item)}>{item}</button>)}</div>{sector === 'Outro' && <input className="service-other-sector" value={otherSector} onChange={(event) => setOtherSector(event.target.value)} placeholder="Digite o setor" aria-label="Nome do outro setor" />}</div>
        <label><span>TIPO DE SERVIÇO *</span><select value={workType} onChange={(event) => setWorkType(event.target.value)}><option value="">Selecione o tipo de serviço</option>{serviceWorkTypes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label><span>ASSUNTO *</span><input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Ex.: limpeza do sistema hidráulico" /></label>
        <label><span>DESCRIÇÃO *</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="Detalhe o serviço que precisa ser executado." /></label>
        <label><span>NOME DO TÉCNICO DESIGNADO *</span><input value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} placeholder="Digite o nome da pessoa que receberá a ordem" /><small className="service-field-hint">Esse nome aparece como responsável na ordem e na lista de tarefas.</small></label>
        <label><span>PRIORIDADE</span><select value={priority} onChange={(event) => setPriority(event.target.value as 'normal' | 'urgent')}><option value="normal">Normal</option><option value="urgent">Urgente</option></select></label>
        <label className="service-photo"><Camera size={14} /><span>{photoName || 'Anexar foto inicial (opcional)'}</span><input type="file" accept="image/*" capture="environment" onChange={(event) => void handlePhoto(event)} /></label>
        {status && <p className="service-status" role="status">{status}</p>}
        <button className="service-submit" type="submit"><span>{editingRecordId ? <CheckCircle2 size={17} /> : <Plus size={17} />}</span>{editingRecordId ? 'Salvar alterações' : 'Criar e atribuir ordem'}</button>
      </form>

      <div className="service-history panel">
        <div className="service-history-heading"><div><span className="panel-kicker">TODOS OS APARELHOS</span><h2>Ordens e registros</h2></div></div>
        {visibleRecords.length > 0 ? <div className="service-record-list">{visibleRecords.map((record) => {
          const recordStatus = record.status ?? 'resolved'
          return <article className={`service-record service-record--${recordStatus}`} key={record.id}>
            <div className="service-record-head"><span className="service-record-sector">{record.sector}</span><span className="service-record-machine">{record.machineId}</span>{record.priority === 'urgent' && <span className="service-record-urgent">URGENTE</span>}<time>{formatDate(record.date)}</time></div>
            <div className="service-record-status-row"><span className={`service-status-badge service-status-badge--${recordStatus}`}>{statusLabel[recordStatus]}</span>{record.code && <span className="service-record-code">{record.code}</span>}</div>
            {record.subject && <p><strong>Assunto:</strong> {record.subject}</p>}
            <p><strong>Descrição:</strong> {record.description}</p>
            <div className="service-record-meta">{record.requester && <span>Emitida por: {record.requester}</span>}<span>{record.assignedTo ? `Responsável: ${record.assignedTo}` : `Operador: ${record.operator || 'não informado'}`}</span></div>
            {record.photoData && <img src={record.photoData} alt={`Foto inicial do serviço em ${record.machineId}`} />}
            {!record.photoData && record.photoName && <span className="service-record-photo-name">Foto inicial: {record.photoName} (imagem não armazenada)</span>}

            <div className="service-record-actions">
              {recordStatus === 'open' && <button type="button" onClick={() => updateStatus(record, 'in_progress')}><Play size={12} /> Iniciar execução</button>}
              {recordStatus === 'in_progress' && <><label className="completion-photo"><Camera size={12} /><span>{completionPhotoById[record.id] ? 'Foto anexada' : 'Anexar foto do feito'}</span><input type="file" accept="image/*" capture="environment" onChange={(event) => void handleCompletionPhoto(record.id, event)} /></label><textarea value={completionById[record.id] ?? ''} onChange={(event) => setCompletionById((current) => ({ ...current, [record.id]: event.target.value }))} rows={2} placeholder="Ex.: substituí o conector, teste realizado e equipamento liberado." /><button type="button" onClick={() => resolveRecord(record)}><CheckCircle2 size={12} /> Marcar como resolvida</button></>}
              <button className="service-record-edit" type="button" onClick={() => startEdit(record)}><Pencil size={12} /> Editar</button>
            </div>

            {recordStatus === 'resolved' && <div className="service-record-completion"><strong>CONCLUSÃO</strong>{record.completionDescription && <p>{record.completionDescription}</p>}{record.completionDate && <time>{formatDate(record.completionDate)}</time>}{record.completionPhotoData && <img src={record.completionPhotoData} alt={`Evidência da conclusão em ${record.machineId}`} />}{record.completionPhotoName && <span>{record.completionPhotoName}</span>}</div>}
            <div className="service-record-corner-actions">{deleteConfirmationId === record.id ? <div className="service-delete-confirm" role="alert"><span>Excluir mesmo?</span><button type="button" onClick={() => { onDelete(record.id); setDeleteConfirmationId(null) }}>Excluir</button><button type="button" onClick={() => setDeleteConfirmationId(null)}>Cancelar</button></div> : <button className="service-record-delete" type="button" aria-label="Excluir ordem" title="Excluir ordem" onClick={() => setDeleteConfirmationId(record.id)}><Trash2 size={14} /></button>}</div>
          </article>
        })}</div> : <div className="service-empty"><HardDrive size={18} /><p>Nenhuma ordem para este filtro.</p></div>}
      </div>
    </div>
    {createdOrder && <div className="service-success-backdrop" role="presentation" onClick={() => setCreatedOrder(null)}><section className="service-success-dialog" role="dialog" aria-modal="true" aria-label="Ordem de serviço emitida" onClick={(event) => event.stopPropagation()}><div className="service-success-header"><div className="service-success-check"><CheckCircle2 size={28} /></div><span className="service-success-kicker">ORDEM DE SERVIÇO</span></div><div className="service-success-details"><strong>{createdOrder.subject || createdOrder.description}</strong>{createdOrder.subject && <p className="service-success-description">{createdOrder.description}</p>}<div className="service-success-meta"><span>{createdOrder.machineId} · {createdOrder.assignedTo}</span><small>{formatDate(createdOrder.date)}</small></div></div><div className="service-success-actions"><button className="service-success-secondary" type="button" onClick={() => { setCreatedOrder(null); setIsFormOpen(true) }}><Plus size={15} /> CRIAR NOVA ORDEM</button><button className="service-success-finish" type="button" onClick={() => setCreatedOrder(null)}>CONCLUIR</button></div></section></div>}
  </section>
}
