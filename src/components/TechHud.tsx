import './TechHud.css'

export type HudTarget = {
  code: string
  identifier: string
  label: string
  source: string
}

export function TechHud({ machineId, target, documentCount }: { machineId: string; target: HudTarget | null; documentCount: number }) {
  return <div className={`tech-hud ${target ? 'tech-hud--tracking' : ''}`} aria-hidden="true">
    <div className="hud-radar"><i /><i /><i /><b /></div>
    <div className="hud-crosshair hud-crosshair--horizontal" />
    <div className="hud-crosshair hud-crosshair--vertical" />

    <div className="hud-readout hud-readout--top">
      <span>VISUALIZAÇÃO AUMENTADA · LOCAL</span>
      <strong>{machineId}</strong>
      <small>SEM TELEMETRIA · SEM PINOS VALIDADOS</small>
    </div>

    {target && <div className="hud-target">
      <div className="hud-target-marker"><i /><i /><i /><i /></div>
      <div className="hud-target-line" />
      <div className="hud-target-card">
        <span>ALVO EM ANÁLISE · POSIÇÃO A CONFIRMAR</span>
        <strong>{target.code}</strong>
        <p>{target.label}</p>
        <div><b>{target.identifier}</b><small>{target.source}</small></div>
      </div>
    </div>}

    <div className="hud-readout hud-readout--bottom">
      <span>ÍNDICE LOCAL · {documentCount.toString().padStart(2, '0')} DOC</span>
      <span>{target ? 'RASTREAMENTO DE TRECHO' : 'VARREDURA EM REPOUSO'}</span>
    </div>
  </div>
}
