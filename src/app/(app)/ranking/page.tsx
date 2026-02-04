"use client"

import { useMemo, useState } from "react"

import {
  getCarverBandBadgeClasses,
  getLatestCarverEvaluation,
  useMockStore,
} from "@/lib/store/mock-store"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default function RankingPage() {
  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)

  const [siteId, setSiteId] = useState("all")
  const [band, setBand] = useState("all")

  const orgSites = useMemo(
    () => data.sites.filter((s) => s.orgId === currentOrgId),
    [currentOrgId, data.sites]
  )
  const siteIds = useMemo(() => new Set(orgSites.map((s) => s.id)), [orgSites])

  const siteById = useMemo(
    () => new Map(orgSites.map((s) => [s.id, s])),
    [orgSites]
  )
  const assetById = useMemo(
    () => new Map(data.assets.map((a) => [a.id, a])),
    [data.assets]
  )
  const threatById = useMemo(
    () => new Map(data.threats.map((t) => [t.id, t])),
    [data.threats]
  )

  const ranked = useMemo(() => {
    const rows = data.scenarios
      .filter((s) => siteIds.has(s.siteId))
      .filter((s) => (siteId === "all" ? true : s.siteId === siteId))
      .map((s) => {
        const ev = getLatestCarverEvaluation(data, s.id, "inherent")
        return {
          scenario: s,
          ev,
          site: siteById.get(s.siteId),
          asset: assetById.get(s.assetId),
          threat: threatById.get(s.threatId),
        }
      })
      .filter((r) => (band === "all" ? true : (r.ev?.band ?? "Pendiente") === band))
      .sort((a, b) => (b.ev?.total ?? 0) - (a.ev?.total ?? 0))

    return rows
  }, [assetById, band, data, siteById, siteId, siteIds, threatById])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ranking</h1>
        <p className="text-sm text-muted-foreground">
          Ordenado por IC inherente (CARVER).
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div>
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
          <div>
            <Label>Banda</Label>
            <Select value={band} onValueChange={setBand}>
              <SelectTrigger>
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="Pendiente">Pendiente</SelectItem>
                <SelectItem value="Bajo">Bajo</SelectItem>
                <SelectItem value="Medio">Medio</SelectItem>
                <SelectItem value="Alto">Alto</SelectItem>
                <SelectItem value="Crítico">Crítico</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end text-xs text-muted-foreground">
            {ranked.length} escenarios
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tabla</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Activo</TableHead>
                <TableHead>Sitio</TableHead>
                <TableHead>Amenaza</TableHead>
                <TableHead>IC</TableHead>
                <TableHead>Banda</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ranked.map((r, idx) => (
                <TableRow key={r.scenario.id}>
                  <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                  <TableCell className="font-medium">{r.asset?.name ?? "—"}</TableCell>
                  <TableCell>{r.site?.name ?? "—"}</TableCell>
                  <TableCell>{r.threat?.name ?? "—"}</TableCell>
                  <TableCell>{r.ev?.total ?? "—"}</TableCell>
                  <TableCell>
                    {r.ev ? (
                      <Badge className={getCarverBandBadgeClasses(r.ev.band)}>
                        {r.ev.band}
                      </Badge>
                    ) : (
                      <Badge variant="outline">Pendiente</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {ranked.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-sm text-muted-foreground">
                    Sin resultados.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

