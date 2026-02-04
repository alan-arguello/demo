"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { Filter, Plus } from "lucide-react"

import {
  getCarverBandBadgeClasses,
  getLatestCarverEvaluation,
  useMockStore,
} from "@/lib/store/mock-store"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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

export default function ScenariosPage() {
  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)

  const [siteId, setSiteId] = useState("all")
  const [band, setBand] = useState("all")
  const [status, setStatus] = useState("all")
  const [query, setQuery] = useState("")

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

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()

    return data.scenarios
      .filter((s) => siteIds.has(s.siteId))
      .filter((s) => (siteId === "all" ? true : s.siteId === siteId))
      .map((s) => {
        const ev = getLatestCarverEvaluation(data, s.id, "inherent")
        const asset = assetById.get(s.assetId)
        const threat = threatById.get(s.threatId)
        const site = siteById.get(s.siteId)
        const evaluated = Boolean(ev)
        const bandValue = ev?.band ?? "Pendiente"
        const total = ev?.total ?? null
        return { s, ev, asset, threat, site, evaluated, bandValue, total }
      })
      .filter((r) => (band === "all" ? true : r.bandValue === band))
      .filter((r) => (status === "all" ? true : status === "evaluated" ? r.evaluated : !r.evaluated))
      .filter((r) => {
        if (!q) return true
        return (
          r.asset?.name.toLowerCase().includes(q) ||
          r.threat?.name.toLowerCase().includes(q) ||
          r.site?.name.toLowerCase().includes(q) ||
          r.s.id.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => (a.total ?? 0) < (b.total ?? 0) ? 1 : -1)
  }, [assetById, band, data, query, siteById, siteId, siteIds, status, threatById])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Escenarios</h1>
          <p className="text-sm text-muted-foreground">
            Evaluar (CARVER) y dar seguimiento.
          </p>
        </div>
        <Button asChild>
          <Link href="/scenario-builder">
            <Plus className="size-4" />
            Crear escenario
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-6">
          <div className="md:col-span-2">
            <Label>Búsqueda</Label>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por sitio/activo/amenaza/ID…"
            />
          </div>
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
          <div>
            <Label>Estado</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="evaluated">Evaluado</SelectItem>
                <SelectItem value="pending">Pendiente</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <div className="text-xs text-muted-foreground">
              <Filter className="mr-1 inline size-4" />
              {rows.length} resultados
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Listado</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Escenario</TableHead>
                <TableHead>IC</TableHead>
                <TableHead>Banda</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.s.id}>
                  <TableCell>
                    <div className="font-medium">{r.asset?.name ?? "Activo"}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.site?.name ?? "Sitio"} · {r.threat?.name ?? "Amenaza"}
                    </div>
                  </TableCell>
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
                  <TableCell>
                    {r.evaluated ? (
                      <Badge variant="outline">Evaluado</Badge>
                    ) : (
                      <Badge variant="outline">Sin evaluar</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/scenarios/${r.s.id}`}>Abrir</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-sm text-muted-foreground">
                    No hay escenarios.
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

