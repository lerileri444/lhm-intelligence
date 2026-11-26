import './CraneIllustration.css'

export function CraneIllustration({ machineId }: { machineId: string }) {
  if (machineId !== 'LHM 03') {
    return <div className="crane-visual-pending"><span>VISUAL DO MODELO PENDENTE</span><strong>{machineId}</strong><p>O render disponível é uma referência do LHM 550. Aguardando imagem correspondente a este equipamento.</p></div>
  }

  return <div className="crane-drawing"><img src="/images/lhm550-reference-render.png" alt="Render de referência do Liebherr LHM 550"/><span className="crane-image-label">RENDER DE REFERÊNCIA · LHM 550</span></div>
}
