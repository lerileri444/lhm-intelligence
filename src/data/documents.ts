export type TechnicalDocument = {
  id: string
  title: string
  type: string
  equipment: string
  machineIds: string[]
  revision: string
  language: string
  pages: number
  date: string
  file: string
  cover?: string
  caution?: string
}

export const technicalDocuments: TechnicalDocument[] = [
  {
    id: 'lhm550-v002',
    title: 'Manual de operação LHM 550 600',
    type: 'Manual de operação',
    equipment: 'LHM 03 · LHM 550',
    machineIds: ['LHM 03'],
    revision: 'V002 · BAL-002',
    language: 'Inglês',
    pages: 678,
    date: '30 jan. 2012',
    file: '/manuals/lhm550-600-operating-manual-en-v002.pdf',
    caution: 'O manual informa que foi preparado para um número de série específico. Confira a placa do LHM 03 antes de usar esta referência.',
  },
  {
    id: 'litronic-diagnoseliste-2013',
    title: 'Lista de diagnósticos Litronic',
    type: 'Lista de falhas e mensagens',
    equipment: 'LHM 03 · aplicação Litronic a confirmar',
    machineIds: ['LHM 03'],
    revision: 'Edição 24 abr. 2013',
    language: 'Alemão',
    pages: 38,
    date: '24 abr. 2013',
    file: '/manuals/litronic-diagnoseliste-04-2013-de.pdf',
    caution: 'A lista diz que é atualizada continuamente. Esta edição registra texto/causa, mas não procedimentos de reparo; confirme a aplicabilidade à versão Litronic e ao número de série.',
  },
  {
    id: 'lhm550-brochure',
    title: 'Folheto técnico LHM 550',
    type: 'Folheto de produto',
    equipment: 'LHM 03 · LHM 550',
    machineIds: ['LHM 03'],
    revision: 'Informações gerais',
    language: 'Inglês',
    pages: 7,
    date: '28 mai. 2025',
    file: '/manuals/lhm550-brochure-en.pdf',
    cover: '/images/lhm550-brochure-cover.png',
  },
  {
    id: 'lhm550-technical-data',
    title: 'Dados técnicos LHM 550',
    type: 'Ficha técnica Liebherr',
    equipment: 'LHM 03 · LHM 550',
    machineIds: ['LHM 03'],
    revision: '3512.03.04 · 2017/06',
    language: 'Inglês',
    pages: 10,
    date: '19 out. 2018',
    file: '/manuals/lhm550-technical-data-rev-2017-06.pdf',
    caution: 'Ficha de dados técnicos, não manual de códigos de falha ou procedimento de reparo.',
  },
  {
    id: 'lhm320-600-pt',
    title: 'Manual de instruções LHM 320–600',
    type: 'Manual de operação',
    equipment: 'Família LHM 320–600',
    machineIds: ['LHM 01', 'LHM 02', 'LHM 03'],
    revision: 'QS3_002_PT · Original',
    language: 'Português',
    pages: 626,
    date: '29 nov. 2011',
    file: '/manuals/lhm320-600-operating-manual-pt.pdf',
    caution: 'A família indicada inclui os modelos da frota, mas a aplicação deve ser confirmada pela configuração e pelo número de série de cada máquina.',
  },
  {
    id: 'lhm320-parts',
    title: 'Catálogo de peças sobresselentes LHM 320',
    type: 'Catálogo de peças',
    equipment: 'LHM 02 · LHM 320',
    machineIds: ['LHM 02'],
    revision: 'Edi??o demonstrativa',
    language: 'Português / Alemão',
    pages: 820,
    date: '14 nov. 2011',
    file: '/manuals/lhm320-spare-parts-pt-de.pdf',
    caution: 'Confirm catalog edition and compatibility with the machine model and serial number before identifying or ordering parts.',
  },
  {
    id: 'lhm320-nenzing-spec-2003',
    title: 'Ficha técnica LHM 320 · Nenzing',
    type: 'Tabela de carga / dados técnicos',
    equipment: 'LHM 02 · LHM 320',
    machineIds: ['LHM 02'],
    revision: '8900 928 14 · 08/2003',
    language: 'Inglês',
    pages: 2,
    date: '01 ago. 2003',
    file: '/manuals/lhm320-technical-spec-nenzing-2003.pdf',
    caution: 'Documento oficial Liebherr-Werk Nenzing, mas de 2003. Tabela de carga, alcance e pesos exigem confirmação do número de série e da configuração do LHM 02 antes de qualquer uso operacional.',
  },
  {
    id: 'lhm320-used-sales-spec',
    title: 'Ficha comercial de LHM 320 usado',
    type: 'Ficha comercial externa · Alatas',
    equipment: 'LHM 320 · série 140.200 (máquina do anúncio)',
    machineIds: [],
    revision: 'Documento reproduzido de página comercial',
    language: 'Inglês',
    pages: 20,
    date: '11 fev. 2015',
    file: '/manuals/lhm320-used-crane-sales-spec-serial-140200.pdf',
    caution: 'Used-machine sales sheet; compatibility is not implied. Confirm the machine plate, model, and configuration before using these data.',
  },
]
