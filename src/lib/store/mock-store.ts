"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import { carverBand, carverTotal } from "@/lib/domain/carver"
import type {
  Asset,
  CarverEvaluation,
  CarverKind,
  CarverScores,
  Control,
  Evidence,
  EvidenceEntityType,
  MitigationAction,
  MitigationStatus,
  Scenario,
  SessionUser,
  Site,
  Threat,
  Zone,
} from "@/lib/domain/types"
import { makeSeedData, type SeedData } from "@/lib/mock/seed"

export type MockData = SeedData & {
  evidences: Evidence[]
}

export type CreateSiteInput = Omit<
  Site,
  "id" | "orgId" | "status" | "contextTags"
> & {
  status?: "active" | "inactive"
  contextTags?: string[]
}

export type UpdateSiteInput = Partial<Omit<Site, "id" | "orgId">>

export type CreateZoneInput = Omit<Zone, "id" | "siteId">
export type UpdateZoneInput = Partial<Omit<Zone, "id" | "siteId">>

export type CreateAssetInput = Omit<Asset, "id" | "siteId" | "evidenceIds">
export type UpdateAssetInput = Partial<Omit<Asset, "id" | "siteId">>

export type CreateThreatInput = Omit<Threat, "id" | "activeBySite">
export type UpdateThreatInput = Partial<Omit<Threat, "id">>

export type CreateScenarioInput = Omit<
  Scenario,
  "id" | "createdAt" | "evidenceIds"
> & {
  evidenceIds?: string[]
}

export type CreateEvidenceInput = {
  entityType: EvidenceEntityType
  entityId: string
  filename: string
  mimeType: string
  size: number
}

export type CreateControlInput = Omit<Control, "id">
export type UpdateControlInput = Partial<Omit<Control, "id">>

export type CreateMitigationInput = Omit<
  MitigationAction,
  "id" | "createdAt" | "status"
> & {
  status?: MitigationStatus
}

type MockState = {
  session: SessionUser | null
  currentOrgId: string | null
  data: MockData

  // Session/org helpers
  setSession: (session: SessionUser | null) => void
  setCurrentOrgId: (orgId: string | null) => void

  // Data lifecycle
  resetData: () => void

  // Sites
  createSite: (orgId: string, input: CreateSiteInput) => string
  updateSite: (siteId: string, input: UpdateSiteInput) => void
  duplicateSite: (siteId: string) => string | null
  toggleArchiveSite: (siteId: string) => void

  // Zones
  createZone: (siteId: string, input: CreateZoneInput) => string
  updateZone: (zoneId: string, input: UpdateZoneInput) => void

  // Assets
  createAsset: (siteId: string, input: CreateAssetInput) => string
  updateAsset: (assetId: string, input: UpdateAssetInput) => void
  addAssetControl: (assetId: string, label: string) => void
  toggleAssetControl: (assetId: string, controlId: string) => void
  removeAssetControl: (assetId: string, controlId: string) => void

  // Threats
  createThreat: (input: CreateThreatInput) => string
  updateThreat: (threatId: string, input: UpdateThreatInput) => void
  setThreatActiveForSite: (
    threatId: string,
    siteId: string,
    active: boolean
  ) => void

  // Scenarios
  createScenario: (input: CreateScenarioInput) => string
  createScenariosBulk: (inputs: CreateScenarioInput[]) => string[]

  // Evidence
  attachEvidence: (input: CreateEvidenceInput) => string

  // CARVER
  saveCarverEvaluation: (
    scenarioId: string,
    kind: CarverKind,
    scores: CarverScores,
    notes?: string
  ) => string

  // Controls
  createControl: (input: CreateControlInput) => string
  updateControl: (controlId: string, input: UpdateControlInput) => void

  // Mitigation
  createMitigationAction: (input: CreateMitigationInput) => string
  updateMitigationStatus: (actionId: string, status: MitigationStatus) => void
  deleteMitigationAction: (actionId: string) => void
}

const seedToData = (): MockData => {
  const seed = makeSeedData()
  return {
    ...seed,
    evidences: [],
  }
}

const nowIso = () => new Date().toISOString()

function newId(prefix: string) {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : String(Math.random()).slice(2)
  return `${prefix}_${id}`
}

export const useMockStore = create<MockState>()(
  persist(
    (set, get) => ({
      session: null,
      currentOrgId: null,
      data: seedToData(),

      setSession: (session) => set({ session }),
      setCurrentOrgId: (orgId) => set({ currentOrgId: orgId }),

      resetData: () =>
        set((state) => ({
          ...state,
          data: seedToData(),
        })),

      createSite: (orgId, input) => {
        const id = newId("site")
        const site: Site = {
          id,
          orgId,
          name: input.name,
          country: input.country,
          city: input.city,
          type: input.type,
          responsible: input.responsible,
          status: input.status ?? "active",
          address: input.address,
          contact: input.contact,
          contextText: input.contextText ?? "",
          contextTags: input.contextTags ?? [],
        }
        set((state) => ({
          data: {
            ...state.data,
            sites: [site, ...state.data.sites],
          },
        }))
        return id
      },
      updateSite: (siteId, input) => {
        set((state) => ({
          data: {
            ...state.data,
            sites: state.data.sites.map((s) =>
              s.id === siteId ? { ...s, ...input } : s
            ),
          },
        }))
      },
      duplicateSite: (siteId) => {
        const state = get()
        const original = state.data.sites.find((s) => s.id === siteId)
        if (!original) return null
        const id = newId("site")
        const copy: Site = {
          ...original,
          id,
          name: `${original.name} (copia)`,
          status: "inactive",
        }
        set((s) => ({
          data: {
            ...s.data,
            sites: [copy, ...s.data.sites],
          },
        }))
        return id
      },
      toggleArchiveSite: (siteId) => {
        set((state) => ({
          data: {
            ...state.data,
            sites: state.data.sites.map((s) =>
              s.id === siteId
                ? { ...s, status: s.status === "active" ? "inactive" : "active" }
                : s
            ),
          },
        }))
      },

      createZone: (siteId, input) => {
        const id = newId("zone")
        const zone: Zone = { ...input, id, siteId }
        set((state) => ({
          data: { ...state.data, zones: [zone, ...state.data.zones] },
        }))
        return id
      },
      updateZone: (zoneId, input) => {
        set((state) => ({
          data: {
            ...state.data,
            zones: state.data.zones.map((z) =>
              z.id === zoneId ? { ...z, ...input } : z
            ),
          },
        }))
      },

      createAsset: (siteId, input) => {
        const id = newId("asset")
        const asset: Asset = { ...input, id, siteId, evidenceIds: [] }
        set((state) => ({
          data: { ...state.data, assets: [asset, ...state.data.assets] },
        }))
        return id
      },
      updateAsset: (assetId, input) => {
        set((state) => ({
          data: {
            ...state.data,
            assets: state.data.assets.map((a) =>
              a.id === assetId ? { ...a, ...input } : a
            ),
          },
        }))
      },
      addAssetControl: (assetId, label) => {
        const trimmed = label.trim()
        if (!trimmed) return
        set((state) => ({
          data: {
            ...state.data,
            assets: state.data.assets.map((a) =>
              a.id === assetId
                ? {
                    ...a,
                    existingControls: [
                      ...a.existingControls,
                      { id: newId("ac"), label: trimmed, checked: false },
                    ],
                  }
                : a
            ),
          },
        }))
      },
      toggleAssetControl: (assetId, controlId) => {
        set((state) => ({
          data: {
            ...state.data,
            assets: state.data.assets.map((a) =>
              a.id === assetId
                ? {
                    ...a,
                    existingControls: a.existingControls.map((c) =>
                      c.id === controlId ? { ...c, checked: !c.checked } : c
                    ),
                  }
                : a
            ),
          },
        }))
      },
      removeAssetControl: (assetId, controlId) => {
        set((state) => ({
          data: {
            ...state.data,
            assets: state.data.assets.map((a) =>
              a.id === assetId
                ? {
                    ...a,
                    existingControls: a.existingControls.filter(
                      (c) => c.id !== controlId
                    ),
                  }
                : a
            ),
          },
        }))
      },

      createThreat: (input) => {
        const id = newId("thr")
        const siteIds = get().data.sites.map((s) => s.id)
        const threat: Threat = {
          ...input,
          id,
          activeBySite: Object.fromEntries(siteIds.map((sid) => [sid, true])),
        }
        set((state) => ({
          data: { ...state.data, threats: [threat, ...state.data.threats] },
        }))
        return id
      },
      updateThreat: (threatId, input) => {
        set((state) => ({
          data: {
            ...state.data,
            threats: state.data.threats.map((t) =>
              t.id === threatId ? { ...t, ...input } : t
            ),
          },
        }))
      },
      setThreatActiveForSite: (threatId, siteId, active) => {
        set((state) => ({
          data: {
            ...state.data,
            threats: state.data.threats.map((t) =>
              t.id === threatId
                ? {
                    ...t,
                    activeBySite: { ...t.activeBySite, [siteId]: active },
                  }
                : t
            ),
          },
        }))
      },

      createScenario: (input) => {
        const id = newId("scn")
        const scenario: Scenario = {
          id,
          siteId: input.siteId,
          assetId: input.assetId,
          threatId: input.threatId,
          situationalContext: input.situationalContext,
          event: input.event,
          operationalImpact: input.operationalImpact,
          legalImpact: input.legalImpact,
          financialImpact: input.financialImpact,
          evidenceIds: input.evidenceIds ?? [],
          createdAt: nowIso(),
        }
        set((state) => ({
          data: {
            ...state.data,
            scenarios: [scenario, ...state.data.scenarios],
          },
        }))
        return id
      },
      createScenariosBulk: (inputs) => {
        const ids: string[] = []
        inputs.forEach((i) => ids.push(get().createScenario(i)))
        return ids
      },

      attachEvidence: (input) => {
        const evidenceId = newId("evi")
        const evidence: Evidence = {
          id: evidenceId,
          entityType: input.entityType,
          entityId: input.entityId,
          filename: input.filename,
          mimeType: input.mimeType,
          size: input.size,
          addedAt: nowIso(),
        }

        set((state) => {
          const nextData: MockData = {
            ...state.data,
            evidences: [evidence, ...state.data.evidences],
          }

          if (input.entityType === "asset") {
            nextData.assets = nextData.assets.map((a) =>
              a.id === input.entityId
                ? { ...a, evidenceIds: [...a.evidenceIds, evidenceId] }
                : a
            )
          }
          if (input.entityType === "scenario") {
            nextData.scenarios = nextData.scenarios.map((s) =>
              s.id === input.entityId
                ? { ...s, evidenceIds: [...s.evidenceIds, evidenceId] }
                : s
            )
          }

          return { data: nextData }
        })
        return evidenceId
      },

      saveCarverEvaluation: (scenarioId, kind, scores, notes) => {
        const id = newId("eval")
        const total = carverTotal(scores)
        const evaluation: CarverEvaluation = {
          id,
          scenarioId,
          kind,
          scores,
          total,
          band: carverBand(total),
          notes,
          createdAt: nowIso(),
        }
        set((state) => ({
          data: {
            ...state.data,
            evaluations: [evaluation, ...state.data.evaluations],
          },
        }))
        return id
      },

      createControl: (input) => {
        const id = newId("ctl")
        const control: Control = { ...input, id }
        set((state) => ({
          data: { ...state.data, controls: [control, ...state.data.controls] },
        }))
        return id
      },
      updateControl: (controlId, input) => {
        set((state) => ({
          data: {
            ...state.data,
            controls: state.data.controls.map((c) =>
              c.id === controlId ? { ...c, ...input } : c
            ),
          },
        }))
      },

      createMitigationAction: (input) => {
        const id = newId("act")
        const action: MitigationAction = {
          id,
          scenarioId: input.scenarioId,
          title: input.title,
          horizon: input.horizon,
          dueDate: input.dueDate,
          status: input.status ?? "todo",
          controlId: input.controlId,
          createdAt: nowIso(),
        }
        set((state) => ({
          data: { ...state.data, actions: [action, ...state.data.actions] },
        }))
        return id
      },
      updateMitigationStatus: (actionId, status) => {
        set((state) => ({
          data: {
            ...state.data,
            actions: state.data.actions.map((a) =>
              a.id === actionId ? { ...a, status } : a
            ),
          },
        }))
      },
      deleteMitigationAction: (actionId) => {
        set((state) => ({
          data: {
            ...state.data,
            actions: state.data.actions.filter((a) => a.id !== actionId),
          },
        }))
      },
    }),
    {
      name: "mario_mock_store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        session: state.session,
        currentOrgId: state.currentOrgId,
        data: state.data,
      }),
    }
  )
)

export function getOrgById(data: MockData, orgId: string | null) {
  return data.orgs.find((o) => o.id === orgId) ?? null
}

export function getSitesForOrg(data: MockData, orgId: string | null) {
  return data.sites.filter((s) => s.orgId === orgId)
}

export function getZonesForSite(data: MockData, siteId: string) {
  return data.zones.filter((z) => z.siteId === siteId)
}

export function getAssetsForSite(data: MockData, siteId: string) {
  return data.assets.filter((a) => a.siteId === siteId)
}

export function getScenariosForSite(data: MockData, siteId: string) {
  return data.scenarios.filter((s) => s.siteId === siteId)
}

export function getThreatById(data: MockData, threatId: string) {
  return data.threats.find((t) => t.id === threatId) ?? null
}

export function getAssetById(data: MockData, assetId: string) {
  return data.assets.find((a) => a.id === assetId) ?? null
}

export function getSiteById(data: MockData, siteId: string) {
  return data.sites.find((s) => s.id === siteId) ?? null
}

export function getLatestCarverEvaluation(
  data: MockData,
  scenarioId: string,
  kind: CarverKind
) {
  return (
    data.evaluations
      .filter((e) => e.scenarioId === scenarioId && e.kind === kind)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0] ?? null
  )
}

export function getCarverBandBadgeClasses(band: string) {
  switch (band) {
    case "Crítico":
      return "bg-red-600 text-white"
    case "Alto":
      return "bg-orange-600 text-white"
    case "Medio":
      return "bg-amber-500 text-black"
    default:
      return "bg-emerald-600 text-white"
  }
}

export function getMitigationStats(actions: MitigationAction[]) {
  const total = actions.length
  const done = actions.filter((a) => a.status === "done").length
  const percent = total === 0 ? 0 : Math.round((done / total) * 100)
  return { total, done, percent }
}
