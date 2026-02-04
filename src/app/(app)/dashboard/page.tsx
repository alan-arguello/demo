"use client"

import Link from "next/link"
import { useMemo } from "react"
import { AlertTriangle, ArrowRight, Plus } from "lucide-react"

import {
  getCarverBandBadgeClasses,
  getLatestCarverEvaluation,
  useMockStore,
} from "@/lib/store/mock-store"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type Kpi = { label: string; value: string; helper?: string }

const NOW_MS = Date.now()

export default function DashboardPage() {
  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)

  const derived = useMemo(() => {
    const orgSites = data.sites.filter((s) => s.orgId === currentOrgId)
    const siteIds = new Set(orgSites.map((s) => s.id))
    const orgScenarios = data.scenarios.filter((s) => siteIds.has(s.siteId))
    const scenarioIds = new Set(orgScenarios.map((s) => s.id))
    const orgActions = data.actions.filter((a) => scenarioIds.has(a.scenarioId))

    const orgActiveSites = orgSites.filter((s) => s.status === "active")

    const scenarioWithInherent = orgScenarios.map((s) => {
      const evalInherent = getLatestCarverEvaluation(data, s.id, "inherent")
      return { scenario: s, evalInherent }
    })

    const evaluatedCount = scenarioWithInherent.filter(
      (x) => x.evalInherent !== null
    ).length

    const evaluatedPercent =
      orgScenarios.length === 0
        ? 0
        : Math.round((evaluatedCount / orgScenarios.length) * 100)

    const highCriticalCount = scenarioWithInherent.filter((x) => {
      const band = x.evalInherent?.band
      return band === "Alto" || band === "Crítico"
    }).length

    const mitigationTotal = orgActions.length
    const mitigationDone = orgActions.filter((a) => a.status === "done").length
    const mitigationPercent =
      mitigationTotal === 0 ? 0 : Math.round((mitigationDone / mitigationTotal) * 100)

    const top5 = [...scenarioWithInherent]
      .sort((a, b) => (b.evalInherent?.total ?? 0) - (a.evalInherent?.total ?? 0))
      .slice(0, 5)

    const missingEvaluations = scenarioWithInherent.filter(
      (x) => x.evalInherent === null
    )
    const overdueActions = orgActions.filter((a) => {
      const due = new Date(a.dueDate).getTime()
      return a.status !== "done" && due < NOW_MS
    })
    const pendingEvidence = scenarioWithInherent.filter((x) => {
      const band = x.evalInherent?.band
      if (band !== "Alto" && band !== "Crítico") return false
      return x.scenario.evidenceIds.length === 0
    })

    const kpis: Kpi[] = [
      { label: "#Sitios", value: String(orgActiveSites.length), helper: "Activos" },
      { label: "#Escenarios", value: String(orgScenarios.length) },
      { label: "%Evaluados", value: `${evaluatedPercent}%`, helper: "IC inherente" },
      { label: "#Alto/#Crítico", value: String(highCriticalCount) },
      { label: "%Mitigaciones", value: `${mitigationPercent}%`, helper: "Completadas" },
    ]

    return {
      orgSites,
      orgScenarios,
      orgActions,
      kpis,
      top5,
      missingEvaluations,
      overdueActions,
      pendingEvidence,
    }
  }, [currentOrgId, data])

  const siteById = useMemo(
    () => new Map(data.sites.map((s) => [s.id, s])),
    [data.sites]
  )
  const assetById = useMemo(
    () => new Map(data.assets.map((a) => [a.id, a])),
    [data.assets]
  )
  const threatById = useMemo(
    () => new Map(data.threats.map((t) => [t.id, t])),
    [data.threats]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Acciones rápidas y métricas (mock).
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild>
            <Link href="/scenarios">
              <ArrowRight className="size-4" />
              Nueva evaluación
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/sites?new=1">
              <Plus className="size-4" />
              Nuevo sitio
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {derived.kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{kpi.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{kpi.value}</div>
              {kpi.helper ? (
                <div className="text-xs text-muted-foreground">{kpi.helper}</div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top 5 escenarios (IC inherente)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Escenario</TableHead>
                  <TableHead>IC</TableHead>
                  <TableHead>Banda</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {derived.top5.map(({ scenario, evalInherent }) => {
                  const site = siteById.get(scenario.siteId)
                  const asset = assetById.get(scenario.assetId)
                  const threat = threatById.get(scenario.threatId)
                  return (
                    <TableRow key={scenario.id}>
                      <TableCell>
                        <div className="font-medium">
                          {asset?.name ?? "Activo"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {site?.name ?? "Sitio"} · {threat?.name ?? "Amenaza"}
                        </div>
                      </TableCell>
                      <TableCell>{evalInherent?.total ?? "—"}</TableCell>
                      <TableCell>
                        {evalInherent ? (
                          <Badge
                            className={getCarverBandBadgeClasses(evalInherent.band)}
                          >
                            {evalInherent.band}
                          </Badge>
                        ) : (
                          <Badge variant="outline">Pendiente</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/scenarios/${scenario.id}`}>Abrir</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
                {derived.top5.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-sm text-muted-foreground">
                      Sin escenarios para esta organización.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alertas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="size-4 text-amber-500" />
                  Faltan evaluaciones
                </div>
                <Badge variant="outline">{derived.missingEvaluations.length}</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="size-4 text-red-500" />
                  Acciones vencidas
                </div>
                <Badge variant="outline">{derived.overdueActions.length}</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="size-4 text-orange-500" />
                  Evidencias pendientes
                </div>
                <Badge variant="outline">{derived.pendingEvidence.length}</Badge>
              </div>
            </div>

            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/scenarios">Ir a escenarios</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/reports">Ver reportes</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
