export type Role = "Admin" | "Analista" | "Cliente"

export type SessionUser = {
  id: string
  email: string
  role: Role
  isGuest: boolean
}

export type Organization = {
  id: string
  name: string
}

export type SiteStatus = "active" | "inactive"

export type Site = {
  id: string
  orgId: string
  name: string
  country: string
  city: string
  type: string
  responsible: string
  status: SiteStatus
  address: string
  contact: {
    name: string
    email: string
    phone: string
  }
  contextText: string
  contextTags: string[]
}

export type Zone = {
  id: string
  siteId: string
  name: string
  type: string
  schedule: string
  criticality: 1 | 2 | 3 | 4 | 5
  notes: string
}

export type AssetControl = {
  id: string
  label: string
  checked: boolean
}

export type Asset = {
  id: string
  siteId: string
  zoneId?: string
  name: string
  category: string
  owner: string
  description: string
  dependencies: string[]
  rtoHours?: number
  rpoHours?: number
  existingControls: AssetControl[]
  evidenceIds: string[]
}

export type Threat = {
  id: string
  name: string
  type: string
  description: string
  categories: string[]
  activeBySite: Record<string, boolean>
}

export type Scenario = {
  id: string
  siteId: string
  assetId: string
  threatId: string
  situationalContext: string
  event: string
  operationalImpact: string
  legalImpact?: string
  financialImpact?: string
  evidenceIds: string[]
  createdAt: string
}

export type EvidenceEntityType = "asset" | "scenario" | "site"

export type Evidence = {
  id: string
  entityType: EvidenceEntityType
  entityId: string
  filename: string
  mimeType: string
  size: number
  addedAt: string
}

export type CarverKind = "inherent" | "residual"

export type CarverBand = "Bajo" | "Medio" | "Alto" | "Crítico"

export type CarverScores = {
  c: number
  a: number
  r: number
  v: number
  e: number
  rec: number
}

export type CarverEvaluation = {
  id: string
  scenarioId: string
  kind: CarverKind
  scores: CarverScores
  total: number
  band: CarverBand
  notes?: string
  createdAt: string
}

export type Control = {
  id: string
  name: string
  category: string
  description: string
  enabled: boolean
}

export type MitigationStatus = "todo" | "doing" | "done"

export type MitigationAction = {
  id: string
  scenarioId: string
  title: string
  horizon: 30 | 60 | 90
  dueDate: string
  status: MitigationStatus
  controlId?: string
  createdAt: string
}

