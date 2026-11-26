export const fleet = [
  { id: 'LHM 01', model: 'LHM 400', serialNumber: null },
  { id: 'LHM 02', model: 'LHM 320', serialNumber: null },
  { id: 'LHM 03', model: 'LHM 550 · manual V002', serialNumber: null },
] as const

export const machineReadings: Record<string, { hourmeter: string | null; fuel: string | null }> = {
  'LHM 01': { hourmeter: null, fuel: null },
  'LHM 02': { hourmeter: null, fuel: null },
  'LHM 03': { hourmeter: '12.847', fuel: null },
}

export const demoFaults = [
  { id: 'fault-01', code: 'DEMO-041', time: '14:28', title: 'Tensão de carga — exemplo', description: 'Valor ilustrativo fora da faixa simulada.', component: 'Alternador (ilustrativo)', severity: 'high' },
  { id: 'fault-02', code: 'DEMO-017', time: '13:56', title: 'Pressão hidráulica — exemplo', description: 'Leitura simulada requer avaliação.', component: 'Sistema hidráulico (ilustrativo)', severity: 'medium' },
] as const

export const demoSystems = [
  { name: 'Motor diesel', state: 'online', status: 'Normal', value: '82 °C' },
  { name: 'Sistema hidráulico', state: 'warning', status: 'Atenção', value: '214 bar' },
  { name: 'Gerador / alternador', state: 'warning', status: 'Atenção', value: '27.4 V' },
  { name: 'Controle e segurança', state: 'online', status: 'Normal', value: 'Ativo' },
] as const

export const lastMaintenanceDate = '2026-11-18'

export const demoEvents = [
  { time: '14:28:16', kind: 'alert', title: 'DEMO-041 · Exemplo de tensão de carga', source: 'Simulação local', status: 'open' },
  { time: '13:56:42', kind: 'alert', title: 'DEMO-017 · Exemplo de pressão hidráulica', source: 'Simulação local', status: 'open' },
  { time: '11:20:08', kind: 'service', title: 'Inspeção visual de rotina (exemplo)', source: 'Registro fictício', status: 'done' },
  { time: '09:42:51', kind: 'system', title: 'Sessão de demonstração iniciada', source: 'Console local', status: 'info' },
] as const

export const manualFindings = [
  {
    id: 'low-battery-voltage',
    terms: ['low battery voltage', 'battery voltage', 'weak battery', 'bateria fraca', 'bateria descarregada', 'tensão da bateria', 'tensão baixa da bateria', 'voltagem baixa da bateria'],
    title: 'Tensão baixa da bateria',
    originalText: 'Low battery voltage — Charge or replace battery. Identify and rectify cause.',
    translation: 'Tensão baixa da bateria — Carregar ou substituir a bateria. Identificar e corrigir a causa.',
    documentedAction: 'Carregar ou substituir a bateria e identificar e corrigir a causa da baixa tensão.',
    reference: 'LHM 550 600 / V002 · Seção 5.1 · página impressa 490',
    pdfPage: 494,
    caution: 'A mensagem não confirma, sozinha, qual componente causou a baixa tensão. Esta tabela não descreve testes elétricos passo a passo.',
  },
  {
    id: 'pressure-transducer',
    terms: ['pressure transducer', 'transducer error', 'pressure sensor error', 'erro no transdutor de pressão', 'transdutor de pressão', 'sensor de pressão com erro'],
    title: 'Erro no transdutor de pressão',
    originalText: 'Pressure transducer error — Contact Liebherr service department.',
    translation: 'Erro no transdutor de pressão — Entrar em contato com o serviço Liebherr.',
    documentedAction: 'A única ação listada nesta entrada é contatar o serviço Liebherr. A tabela não fornece teste ou procedimento de reparo para essa mensagem.',
    reference: 'LHM 550 600 / V002 · Seção 5.1 · página impressa 488',
    pdfPage: 492,
    caution: 'A mensagem não confirma que o transdutor esteja defeituoso; não troque uma peça apenas com base neste alerta.',
  },
  {
    id: 'engine-oil-pressure',
    terms: ['diesel motor oil pressure too low', 'engine oil pressure', 'low engine oil pressure', 'pressão do óleo', 'pressão do óleo do motor', 'óleo do motor com pressão baixa', 'oil pressure'],
    title: 'Pressão do óleo do motor muito baixa',
    originalText: 'Diesel motor oil pressure too low — Switch off engine immediately and identify and rectify cause.',
    translation: 'Pressão do óleo do motor diesel muito baixa — Desligar o motor imediatamente e identificar e corrigir a causa.',
    documentedAction: 'Desligar o motor imediatamente. Identificar e corrigir a causa. A seção seguinte acrescenta: se a causa não puder ser determinada e corrigida, contatar o serviço Liebherr.',
    reference: 'LHM 550 600 / V002 · Seção 5.1.3 · página impressa 498–499',
    pdfPage: 502,
    caution: 'Alerta crítico conforme o manual; siga também os procedimentos de segurança e a autoridade operacional do terminal.',
  },
] as const

// Demonstration sample for panel message search.
export const panelAlerts = [
  { id: 'PANEL-DEMO-01', code: 'PANEL-DEMO-01', title: 'Mensagem de painel (exemplo)', message: 'Exemplo demonstrativo de busca por mensagens do painel.', terms: ['mensagem de painel exemplo', 'PANEL-DEMO-01'] },
] as const

const e550Reference = 'Lista de diagnóstico Litronic · Controle geral E550–E569 · edição 24.04.2013 · página impressa 162'
const e550Caution = 'A lista apresenta identificadores e causas, mas não contém procedimento de reparo nesta entrada. Confirme se esta edição corresponde à versão/configuração Litronic do equipamento.'

export const litronicFaultCodes = [
  { id: 'E550', codes: ['E550'], title: 'Temperatura S1', newIdentifier: 'S1+A-KF10', oldIdentifier: 'S1_TEMP<>', originalCause: 'Über- oder Untertemperatur S1', causePt: 'Temperatura acima ou abaixo do limite em S1.' },
  { id: 'E551', codes: ['E551'], title: 'Sequência de fases', newIdentifier: 'S1+A-F1', oldIdentifier: 'S1-AK1F / + AF21', originalCause: 'Phasenfolgefehler Drehstromnetz', causePt: 'Falha na sequência de fases da rede trifásica.' },
  { id: 'E552', codes: ['E552'], title: 'Proteção do motor', newIdentifier: 'S1+A-F4', oldIdentifier: 'S1-AQ2F / + AF4', originalCause: 'Motorschutzschalter ausgelöst', causePt: 'Disjuntor de proteção do motor acionado.' },
  { id: 'E553', codes: ['E553'], title: 'Circuito de parada de emergência', newIdentifier: 'S1+A-F10', oldIdentifier: 'S1-AF1F / + AF1', originalCause: 'Notauskreis ausgelöst / Ausfall Notausschaltgerät', causePt: 'Circuito de emergência acionado ou falha do dispositivo de parada de emergência.' },
  { id: 'E554', codes: ['E554'], title: 'Isolamento da tensão de controle', newIdentifier: 'S1-AK2F', oldIdentifier: '—', originalCause: 'Isolationsfehler Steuerspannung 115V', causePt: 'Falha de isolamento na tensão de controle de 115 V.' },
  { id: 'E555', codes: ['E555'], title: 'Contator principal S1-BA2/E6', newIdentifier: 'S1+A-Q0', oldIdentifier: 'S1-AK0M', originalCause: 'Störung S1-BA2 / E6 (Hauptschütz)', causePt: 'Falha S1-BA2/E6 (contator principal).' },
  { id: 'E556', codes: ['E556'], title: 'Readback AK0M', newIdentifier: 'S1+A-Q0', oldIdentifier: 'S1-AK0M / + AQ0', originalCause: 'Rücklesefehler AK0M', causePt: 'Erro de leitura/retorno AK0M.' },
  { id: 'E557', codes: ['E557'], title: 'Contator principal de S4', newIdentifier: 'S1+E-Q0', oldIdentifier: 'S1_AK01M', originalCause: 'Hauptschütz für S4', causePt: 'Contator principal para S4.' },
  { id: 'E558', codes: ['E558'], title: 'Disjuntor automático MK80', newIdentifier: 'S1+A-F6', oldIdentifier: 'S1_AF6F / + AF6', originalCause: 'Sicherungsautomat hat ausgelöst (MK80)', causePt: 'Disjuntor automático acionado (MK80).' },
  { id: 'E559', codes: ['E559'], title: 'Disjuntor automático', newIdentifier: 'S1+A-F8', oldIdentifier: 'S1-AQ6F', originalCause: 'Sicherungsautomat hat ausgelöst', causePt: 'Disjuntor automático acionado.' },
  { id: 'E560', codes: ['E560'], title: 'Falha no sistema de segurança — função a confirmar', newIdentifier: 'S1+A-KF10', oldIdentifier: 'S1_AA1F / + AKF10', originalCause: 'Störung SS SKALIEREN', causePt: 'A lista identifica uma falha no sistema de segurança, mas não descreve a função específica neste documento.' },
  { id: 'E561', codes: ['E561'], title: 'Falha no sistema de segurança — montagem', newIdentifier: 'S1+A-KF10', oldIdentifier: 'S1_AA1F / + AKF10', originalCause: 'Störung SS MONTAGE', causePt: 'Falha no sistema de segurança relacionada à montagem.' },
  { id: 'E562', codes: ['E562'], title: 'Falha no sistema de segurança — sobrecarga 125%', newIdentifier: 'S1+A-KF10', oldIdentifier: 'S1_AA1F / + AKF10', originalCause: 'Störung SS ÜBERLAST 125 %', causePt: 'Falha no sistema de segurança relacionada à sobrecarga de 125%.' },
  { id: 'E563', codes: ['E563'], title: 'Falha no sistema de segurança — aprendizagem ou transporte de carga/pessoas', newIdentifier: 'S1+A-KF10 / S1+H-S5', oldIdentifier: 'S1_AA1F / + AKF10', originalCause: 'Störung SS TEACHEN ODER Störung SS Last-Personen-transport (nur Karrena-Winde)', causePt: 'A lista relaciona a falha ao modo de aprendizagem ou ao transporte de carga/pessoas; a segunda condição é indicada somente para guincho Karrena.' },
  { id: 'E564', codes: ['E564'], title: 'Disjuntor de proteção do motor do freio de rotação', newIdentifier: 'S1+B-Q1', oldIdentifier: 'DQ1F', originalCause: 'Motorschutzschalter Drallfänger', causePt: 'Disjuntor de proteção do motor do freio de rotação; confirme a identificação do componente na configuração desta máquina.' },
  { id: 'E565', codes: ['E565'], title: 'Disjuntor automático', newIdentifier: 'S1+A-F9', oldIdentifier: 'S1_AF10F / + AF10', originalCause: 'Sicherungsautomat hat ausgelöst', causePt: 'Disjuntor automático acionado.' },
  { id: 'E566', codes: ['E566'], title: 'Disjuntor automático', newIdentifier: 'S1+A-F11', oldIdentifier: 'S1_AF11F / + AF11', originalCause: 'Sicherungsautomat hat ausgelöst', causePt: 'Disjuntor automático acionado.' },
  { id: 'E567', codes: ['E567'], title: 'Disjuntor automático', newIdentifier: 'S1+A-F9', oldIdentifier: 'S1-AQ9F', originalCause: 'Sicherungsautomat hat ausgelöst', causePt: 'Disjuntor automático acionado.' },
  { id: 'E568', codes: ['E568'], title: 'Disjuntor automático', newIdentifier: 'S1+I-Q1', oldIdentifier: 'S1-IQ1F', originalCause: 'Sicherungsautomat hat ausgelöst', causePt: 'Disjuntor automático acionado.' },
  { id: 'E569', codes: ['E569'], title: 'Disjuntor automático', newIdentifier: 'S1+I-F1', oldIdentifier: 'S1-IQ2F', originalCause: 'Sicherungsautomat hat ausgelöst', causePt: 'Disjuntor automático acionado.' },
].map((fault) => ({ ...fault, reference: e550Reference, pdfPage: 8, caution: e550Caution }))
