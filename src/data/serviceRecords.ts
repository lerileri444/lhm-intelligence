export type ServiceStatus = 'open' | 'in_progress' | 'resolved'

export type ServiceRecord = {
  id: string
  machineId: string
  sector: string
  workType?: string
  code: string
  subject?: string
  description: string
  part: string
  operator: string
  requester?: string
  supervisor?: string
  date: string
  status?: ServiceStatus
  priority?: 'normal' | 'urgent'
  assignedTo?: string
  instructions?: string
  completionDescription?: string
  completionDate?: string
  completionPhotoName?: string
  completionPhotoData?: string
  photoName?: string
  photoData?: string
  createdAt: string
}

const STORAGE_KEY = 'lhm-service-records-v1'

export const serviceSectors = [
  'Turno',
  'Administrativo',
  'Liebherr',
  'Outro',
] as const

export const serviceWorkTypes = [
  'Mecânico',
  'Elétrico',
  'Hidráulico',
  'Lavagem',
  'Limpeza',
  'Operação',
  'Administrativo',
  'Outro',
] as const

export const maintenanceEquipment = [
  'LHM 01',
  'LHM 02',
  'LHM 03',
  'FH 01',
  'FH 02',
  'FH 03',
  'FH 04',
  'FH 05',
  'FH 06',
  'GH 01',
  'GH 02',
  'GH 03',
  'GH 04',
] as const

export function loadServiceRecords(): ServiceRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ServiceRecord[]) : []
  } catch {
    return []
  }
}

export function persistServiceRecords(records: ServiceRecord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
    return true
  } catch {
    return false
  }
}
