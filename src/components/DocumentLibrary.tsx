import { useMemo, useState } from 'react'
import { BookOpen, Download, ExternalLink, FileText, Search, ShieldCheck } from 'lucide-react'
import { technicalDocuments } from '../data/documents'
import './DocumentLibrary.css'

const normalize = (value: string) => value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function DocumentLibrary({ machineId }: { machineId: string }) {
  const [query, setQuery] = useState('')
  const filteredDocuments = useMemo(() => {
    const normalizedQuery = normalize(query.trim())
    return technicalDocuments.filter((document) => {
      const matchesMachine = document.machineIds.includes(machineId)
      const searchableText = normalize(`${document.title} ${document.type} ${document.equipment} ${document.revision} ${document.language}`)
      const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery)
      return matchesMachine && matchesQuery
    })
  }, [machineId, query])

  return (
    <section className="document-library">
      <div className="library-summary panel">
        <div className="library-summary-icon"><BookOpen size={20} /></div>
        <div className="library-summary-copy">
          <span className="panel-kicker">ARQUIVOS LOCAIS · CONSULTA POR EQUIPAMENTO</span>
          <h2>Documentação técnica</h2>
          <p>PDFs disponíveis neste dispositivo para abrir, consultar e baixar. O conteúdo também é pesquisado pela busca indexada da tela inicial e pelo assistente.</p>
        </div>
        <div className="library-count"><strong>{filteredDocuments.length.toString().padStart(2, '0')}</strong><span>DOCUMENTOS</span></div>
      </div>

      <div className="library-toolbar">
        <div className="library-machine"><span className="library-live-dot" /> EQUIPAMENTO <strong>{machineId}</strong></div>
        <label className="library-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filtrar documentos..." aria-label="Filtrar documentos" /></label>
      </div>

      {filteredDocuments.length > 0 ? (
        <div className="document-grid">
          {filteredDocuments.map((document) => (
            <article className="document-card panel" key={document.id}>
              <div className={`document-cover ${document.cover ? 'document-cover--image' : ''}`}>
                {document.cover ? <img src={document.cover} alt="Capa do folheto oficial do LHM 550" /> : <><FileText size={25} /><span>PDF / {document.language.toUpperCase()}</span></>}
                <span className="document-pages">{document.pages} PÁG.</span>
              </div>
              <div className="document-details">
                <div className="document-type-row"><span className="document-type">{document.type}</span><span className="document-language">{document.language}</span></div>
                <h3>{document.title}</h3>
                <p className="document-equipment">{document.equipment}</p>
                <div className="document-meta"><span>{document.revision}</span><span>{document.date}</span></div>
                {document.caution && <div className="document-caution"><ShieldCheck size={14} /><span>{document.caution}</span></div>}
                <div className="document-actions"><a href={document.file} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Abrir PDF</a><a href={document.file} download><Download size={14} /> Baixar</a></div>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="library-empty panel"><Search size={18} /><p>Nenhum documento corresponde a esse filtro.</p></div>}

      <p className="library-footnote">Os documentos podem ter aplicação limitada por número de série, configuração ou revisão. Confira a identificação da máquina antes de usar tabelas ou dados de peças.</p>
    </section>
  )
}
