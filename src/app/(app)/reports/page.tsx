"use client"

import { useMemo, useState } from "react"
import { Download } from "lucide-react"
import { toast } from "sonner"

import { downloadTextFile, toCsv } from "@/lib/csv"
import { useMockStore, getLatestCarverEvaluation } from "@/lib/store/mock-store"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"

export default function ReportsPage() {
  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)

  const [siteId, setSiteId] = useState<string>("all")

  const orgSites = useMemo(
    () => data.sites.filter((s) => s.orgId === currentOrgId),
    [currentOrgId, data.sites]
  )
  const siteIds = useMemo(() => new Set(orgSites.map((s) => s.id)), [orgSites])

  const assetById = useMemo(
    () => new Map(data.assets.map((a) => [a.id, a])),
    [data.assets]
  )
  const threatById = useMemo(
    () => new Map(data.threats.map((t) => [t.id, t])),
    [data.threats]
  )
  const siteById = useMemo(
    () => new Map(orgSites.map((s) => [s.id, s])),
    [orgSites]
  )

  const orgScenarios = useMemo(
    () => data.scenarios.filter((s) => siteIds.has(s.siteId)),
    [data.scenarios, siteIds]
  )

  const filteredScenarios = useMemo(
    () =>
      orgScenarios.filter((s) => (siteId === "all" ? true : s.siteId === siteId)),
    [orgScenarios, siteId]
  )

  const summary = useMemo(() => {
    const total = filteredScenarios.length
    const withEval = filteredScenarios.filter(
      (s) => getLatestCarverEvaluation(data, s.id, "inherent") !== null
    ).length
    const percent = total === 0 ? 0 : Math.round((withEval / total) * 100)

    const bandCounts: Record<string, number> = {
      Bajo: 0,
      Medio: 0,
      Alto: 0,
      Crítico: 0,
      Pendiente: 0,
    }
    const threatCounts = new Map<string, number>()
    for (const scn of filteredScenarios) {
      const ev = getLatestCarverEvaluation(data, scn.id, "inherent")
      const band = ev?.band ?? "Pendiente"
      bandCounts[band] = (bandCounts[band] ?? 0) + 1
      threatCounts.set(scn.threatId, (threatCounts.get(scn.threatId) ?? 0) + 1)
    }
    const topThreats = [...threatCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => ({ name: threatById.get(id)?.name ?? id, count }))

    return { total, percent, bandCounts, topThreats }
  }, [data, filteredScenarios, threatById])

  const exportScenarios = () => {
    const headers = [
      "scenarioId",
      "site",
      "asset",
      "threat",
      "inherentTotal",
      "inherentBand",
      "residualTotal",
      "residualBand",
      "createdAt",
    ]

    const rows = filteredScenarios.map((s) => {
      const site = siteById.get(s.siteId)?.name ?? s.siteId
      const asset = assetById.get(s.assetId)?.name ?? s.assetId
      const threat = threatById.get(s.threatId)?.name ?? s.threatId
      const inh = getLatestCarverEvaluation(data, s.id, "inherent")
      const res = getLatestCarverEvaluation(data, s.id, "residual")
      return [
        s.id,
        site,
        asset,
        threat,
        inh?.total ?? "",
        inh?.band ?? "",
        res?.total ?? "",
        res?.band ?? "",
        s.createdAt,
      ]
    })

    downloadTextFile({
      filename: `reporte_escenarios_${siteId === "all" ? "org" : siteId}.csv`,
      content: toCsv(headers, rows),
      mimeType: "text/csv;charset=utf-8",
    })
    toast.success("Reporte exportado.")
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reportes</h1>
          <p className="text-sm text-muted-foreground">
            Resúmenes y export (mock).
          </p>
        </div>
        <Button variant="outline" onClick={exportScenarios}>
          <Download className="size-4" />
          Exportar CSV
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Selector</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <Label>Sitio</Label>
            <Select value={siteId} onValueChange={setSiteId}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {orgSites.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end text-xs text-muted-foreground">
            {summary.total} escenarios en alcance
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Evaluación</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm text-muted-foreground">
              % Evaluados (IC inherente):{" "}
              <span className="font-medium">{summary.percent}%</span>
            </div>
            <Separator />
            <div className="space-y-2">
              <div className="text-sm font-medium">Distribución por banda</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(summary.bandCounts).map(([k, v]) => (
                  <Badge key={k} variant="outline">
                    {k}: {v}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top amenazas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {summary.topThreats.map((t) => (
              <div key={t.name} className="flex items-center justify-between">
                <span className="text-sm">{t.name}</span>
                <Badge variant="outline">{t.count}</Badge>
              </div>
            ))}
            {summary.topThreats.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

