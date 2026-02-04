"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Download, Plus, ShieldAlert } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { downloadTextFile, toCsv } from "@/lib/csv"
import { formatScenarioPreview } from "@/lib/domain/carver"
import {
  getCarverBandBadgeClasses,
  getLatestCarverEvaluation,
  useMockStore,
} from "@/lib/store/mock-store"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"

const zoneSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  schedule: z.string().min(1),
  criticality: z.string().regex(/^[1-5]$/, "Criticidad debe ser 1-5."),
  notes: z.string().optional(),
})
type ZoneForm = z.infer<typeof zoneSchema>

const assetSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  owner: z.string().min(1),
  zoneId: z.string().optional(),
  description: z.string().min(1),
  dependencies: z.string().optional(),
  rtoHours: z.string().optional(),
  rpoHours: z.string().optional(),
})
type AssetForm = z.infer<typeof assetSchema>

export default function SiteDetailPage({
  params,
}: {
  params: { siteId: string }
}) {
  const { siteId } = params

  const data = useMockStore((s) => s.data)
  const updateSite = useMockStore((s) => s.updateSite)
  const createZone = useMockStore((s) => s.createZone)
  const updateZone = useMockStore((s) => s.updateZone)
  const createAsset = useMockStore((s) => s.createAsset)

  const site = data.sites.find((s) => s.id === siteId) ?? null

  const zones = useMemo(
    () => data.zones.filter((z) => z.siteId === siteId),
    [data.zones, siteId]
  )
  const assets = useMemo(
    () => data.assets.filter((a) => a.siteId === siteId),
    [data.assets, siteId]
  )
  const scenarios = useMemo(
    () => data.scenarios.filter((s) => s.siteId === siteId),
    [data.scenarios, siteId]
  )

  const threatById = useMemo(
    () => new Map(data.threats.map((t) => [t.id, t])),
    [data.threats]
  )

  const assetById = useMemo(
    () => new Map(data.assets.map((a) => [a.id, a])),
    [data.assets]
  )

  const distributions = useMemo(() => {
    const counts: Record<string, number> = {
      Bajo: 0,
      Medio: 0,
      Alto: 0,
      Crítico: 0,
      Pendiente: 0,
    }
    for (const scn of scenarios) {
      const ev = getLatestCarverEvaluation(data, scn.id, "inherent")
      if (!ev) {
        counts.Pendiente++
        continue
      }
      counts[ev.band] = (counts[ev.band] ?? 0) + 1
    }
    return counts
  }, [data, scenarios])

  const evidences = useMemo(() => {
    const assetIds = new Set(assets.map((a) => a.id))
    const scenarioIds = new Set(scenarios.map((s) => s.id))
    return data.evidences.filter((e) => {
      if (e.entityType === "site") return e.entityId === siteId
      if (e.entityType === "asset") return assetIds.has(e.entityId)
      if (e.entityType === "scenario") return scenarioIds.has(e.entityId)
      return false
    })
  }, [assets, data.evidences, scenarios, siteId])

  const siteReport = useMemo(() => {
    const evaluated = scenarios.filter(
      (s) => getLatestCarverEvaluation(data, s.id, "inherent") !== null
    ).length
    const evaluatedPercent =
      scenarios.length === 0
        ? 0
        : Math.round((evaluated / scenarios.length) * 100)

    const threatCounts = new Map<string, number>()
    for (const scn of scenarios) {
      threatCounts.set(scn.threatId, (threatCounts.get(scn.threatId) ?? 0) + 1)
    }
    const topThreats = [...threatCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([threatId, count]) => ({
        threat: threatById.get(threatId)?.name ?? threatId,
        count,
      }))

    return { evaluatedPercent, topThreats }
  }, [data, scenarios, threatById])

  const [tagInput, setTagInput] = useState("")
  const [contextDraft, setContextDraft] = useState(site?.contextText ?? "")

  const [zoneDialogOpen, setZoneDialogOpen] = useState(false)
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null)

  const [assetDialogOpen, setAssetDialogOpen] = useState(false)

  const zoneForm = useForm<ZoneForm>({
    resolver: zodResolver(zoneSchema),
    defaultValues: {
      name: "",
      type: "",
      schedule: "",
      criticality: "3",
      notes: "",
    },
  })

  const assetForm = useForm<AssetForm>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      name: "",
      category: "",
      owner: "",
      zoneId: "",
      description: "",
      dependencies: "",
      rtoHours: "",
      rpoHours: "",
    },
  })

  if (!site) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sitio no encontrado</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            El sitio <span className="font-mono">{siteId}</span> no existe en el
            mock actual.
          </p>
          <Button asChild variant="outline">
            <Link href="/sites">Volver a sitios</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  const openCreateZone = () => {
    setEditingZoneId(null)
    zoneForm.reset({
      name: "",
      type: "",
      schedule: "",
      criticality: "3",
      notes: "",
    })
    setZoneDialogOpen(true)
  }

  const openEditZone = (zoneId: string) => {
    const zone = zones.find((z) => z.id === zoneId)
    if (!zone) return
    setEditingZoneId(zoneId)
    zoneForm.reset({
      name: zone.name,
      type: zone.type,
      schedule: zone.schedule,
      criticality: String(zone.criticality),
      notes: zone.notes,
    })
    setZoneDialogOpen(true)
  }

  const submitZone = (values: ZoneForm) => {
    const criticality = Number(values.criticality) as 1 | 2 | 3 | 4 | 5
    if (editingZoneId) {
      updateZone(editingZoneId, {
        ...values,
        criticality,
        notes: values.notes ?? "",
      })
      toast.success("Zona actualizada.")
    } else {
      createZone(siteId, {
        ...values,
        criticality,
        notes: values.notes ?? "",
      })
      toast.success("Zona creada.")
    }
    setZoneDialogOpen(false)
  }

  const openCreateAsset = () => {
    assetForm.reset({
      name: "",
      category: "",
      owner: "",
      zoneId: zones[0]?.id ?? "",
      description: "",
      dependencies: "",
      rtoHours: "",
      rpoHours: "",
    })
    setAssetDialogOpen(true)
  }

  const submitAsset = (values: AssetForm) => {
    const parseOptionalInt = (value: string | undefined) => {
      const trimmed = String(value ?? "").trim()
      if (!trimmed) return undefined
      const num = Number(trimmed)
      return Number.isFinite(num) ? Math.max(0, Math.round(num)) : undefined
    }

    const deps = (values.dependencies ?? "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)

    createAsset(siteId, {
      name: values.name,
      category: values.category,
      owner: values.owner,
      zoneId: values.zoneId || undefined,
      description: values.description,
      dependencies: deps,
      rtoHours: parseOptionalInt(values.rtoHours),
      rpoHours: parseOptionalInt(values.rpoHours),
      existingControls: [],
    })
    toast.success("Activo creado.")
    setAssetDialogOpen(false)
  }

  const addTag = () => {
    const t = tagInput.trim()
    if (!t) return
    const next = Array.from(new Set([...(site.contextTags ?? []), t]))
    updateSite(siteId, { contextTags: next })
    setTagInput("")
  }

  const removeTag = (t: string) => {
    updateSite(siteId, { contextTags: site.contextTags.filter((x) => x !== t) })
  }

  const saveContext = () => {
    updateSite(siteId, { contextText: contextDraft })
    toast.success("Contexto actualizado.")
  }

  const exportInventory = () => {
    const headers = [
      "siteId",
      "siteName",
      "assetId",
      "assetName",
      "category",
      "owner",
      "zone",
      "rtoHours",
      "rpoHours",
      "dependencies",
    ]
    const zoneById = new Map(zones.map((z) => [z.id, z]))
    const rows = assets.map((a) => [
      site.id,
      site.name,
      a.id,
      a.name,
      a.category,
      a.owner,
      a.zoneId ? zoneById.get(a.zoneId)?.name ?? "" : "",
      a.rtoHours ?? "",
      a.rpoHours ?? "",
      a.dependencies.join("; "),
    ])
    const csv = toCsv(headers, rows)
    downloadTextFile({
      filename: `inventario_${site.name.replaceAll(" ", "_")}.csv`,
      content: csv,
      mimeType: "text/csv;charset=utf-8",
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{site.name}</h1>
            <Badge
              variant="outline"
              className={cn(
                site.status === "active"
                  ? "border-emerald-600/40 text-emerald-700 dark:text-emerald-300"
                  : "border-zinc-400/40 text-muted-foreground"
              )}
            >
              {site.status === "active" ? "Activo" : "Inactivo"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {site.city}, {site.country} · {site.type}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={openCreateAsset} variant="outline">
            <Plus className="size-4" />
            Agregar activo
          </Button>
          <Button onClick={openCreateZone} variant="outline">
            <Plus className="size-4" />
            Agregar zona
          </Button>
          <Button asChild>
            <Link href={`/scenario-builder?siteId=${encodeURIComponent(siteId)}`}>
              <ShieldAlert className="size-4" />
              Crear escenario
            </Link>
          </Button>
          <Button onClick={exportInventory} variant="outline">
            <Download className="size-4" />
            Exportar inventario
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Datos generales</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Dirección</div>
              <div className="text-sm">{site.address}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Responsable</div>
              <div className="text-sm">{site.responsible}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Contacto</div>
              <div className="text-sm">{site.contact.name}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Email</div>
              <div className="text-sm">{site.contact.email}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span>#Activos</span>
              <span className="font-medium">{assets.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>#Escenarios</span>
              <span className="font-medium">{scenarios.length}</span>
            </div>
            <Separator />
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">Distribución (IC)</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(distributions).map(([k, v]) => (
                  <Badge key={k} variant="outline">
                    {k}: {v}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Contexto situacional actual</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={contextDraft}
            onChange={(e) => setContextDraft(e.target.value)}
            rows={4}
          />
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2">
              {(site.contextTags ?? []).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => removeTag(t)}
                  className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground hover:bg-accent"
                  title="Eliminar etiqueta"
                >
                  {t} <span className="text-xs">×</span>
                </button>
              ))}
              {(site.contextTags ?? []).length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  Sin etiquetas.
                </span>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Agregar etiqueta…"
                className="h-9 w-48"
              />
              <Button type="button" variant="outline" onClick={addTag}>
                Agregar
              </Button>
              <Button type="button" onClick={saveContext}>
                Guardar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="zones" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="zones">Zonas</TabsTrigger>
          <TabsTrigger value="assets">Activos</TabsTrigger>
          <TabsTrigger value="scenarios">Escenarios</TabsTrigger>
          <TabsTrigger value="evidence">Evidencias</TabsTrigger>
          <TabsTrigger value="reports">Reportes</TabsTrigger>
        </TabsList>

        <TabsContent value="zones" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Zonas / áreas (opcional)</CardTitle>
              <Button variant="outline" onClick={openCreateZone}>
                <Plus className="size-4" />
                Crear zona
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Horario</TableHead>
                    <TableHead>Criticidad</TableHead>
                    <TableHead>Notas</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {zones.map((z) => (
                    <TableRow key={z.id}>
                      <TableCell className="font-medium">{z.name}</TableCell>
                      <TableCell>{z.type}</TableCell>
                      <TableCell>{z.schedule}</TableCell>
                      <TableCell>{z.criticality}</TableCell>
                      <TableCell className="max-w-[320px] truncate">
                        {z.notes}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditZone(z.id)}
                        >
                          Editar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {zones.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-sm text-muted-foreground"
                      >
                        No hay zonas.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assets" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Activos</CardTitle>
              <Button variant="outline" onClick={openCreateAsset}>
                <Plus className="size-4" />
                Crear activo
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Activo</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Dueño</TableHead>
                    <TableHead>Zona</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assets.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.name}</TableCell>
                      <TableCell>{a.category}</TableCell>
                      <TableCell>{a.owner}</TableCell>
                      <TableCell>
                        {a.zoneId ? zones.find((z) => z.id === a.zoneId)?.name : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/assets/${a.id}`}>Ver detalle</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {assets.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="text-sm text-muted-foreground"
                      >
                        No hay activos.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scenarios" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Escenarios</CardTitle>
              <Button asChild>
                <Link href={`/scenario-builder?siteId=${encodeURIComponent(siteId)}`}>
                  <Plus className="size-4" />
                  Crear escenario
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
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
                  {scenarios.map((s) => {
                    const asset = assetById.get(s.assetId)
                    const threat = threatById.get(s.threatId)
                    const ev = getLatestCarverEvaluation(data, s.id, "inherent")
                    return (
                      <TableRow key={s.id}>
                        <TableCell>
                          <div className="font-medium">{asset?.name ?? "Activo"}</div>
                          <div className="text-xs text-muted-foreground">
                            {threat?.name ?? "Amenaza"} ·{" "}
                            {formatScenarioPreview({
                              situationalContext: s.situationalContext,
                              event: s.event,
                              operationalImpact: s.operationalImpact,
                              legalImpact: s.legalImpact,
                              financialImpact: s.financialImpact,
                            })}
                          </div>
                        </TableCell>
                        <TableCell>{ev?.total ?? "—"}</TableCell>
                        <TableCell>
                          {ev ? (
                            <Badge className={getCarverBandBadgeClasses(ev.band)}>
                              {ev.band}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Pendiente</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/scenarios/${s.id}`}>Abrir</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {scenarios.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-sm text-muted-foreground"
                      >
                        No hay escenarios.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evidence" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Evidencias</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {evidences.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{e.filename}</div>
                    <div className="text-xs text-muted-foreground">
                      {e.entityType}:{e.entityId} · {Math.round(e.size / 1024)} KB
                    </div>
                  </div>
                  <Badge variant="outline">{new Date(e.addedAt).toLocaleDateString()}</Badge>
                </div>
              ))}
              {evidences.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay evidencias asociadas.
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                Nota: este mock guarda solo metadata (no archivos reales).
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Reportes (mock)</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <div className="text-sm font-medium">Evaluación</div>
                <div className="text-sm text-muted-foreground">
                  % Evaluados (IC inherente):{" "}
                  <span className="font-medium">{siteReport.evaluatedPercent}%</span>
                </div>
                <Separator />
                <div className="text-sm font-medium">Top amenazas</div>
                <div className="space-y-2">
                  {siteReport.topThreats.map((t) => (
                    <div key={t.threat} className="flex items-center justify-between">
                      <span className="text-sm">{t.threat}</span>
                      <Badge variant="outline">{t.count}</Badge>
                    </div>
                  ))}
                  {siteReport.topThreats.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Sin datos.</p>
                  ) : null}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">Distribución por banda</div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(distributions).map(([k, v]) => (
                    <Badge key={k} variant="outline">
                      {k}: {v}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Exporta inventario desde la cabecera (CSV).
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={zoneDialogOpen} onOpenChange={setZoneDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingZoneId ? "Editar zona" : "Crear zona"}</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={zoneForm.handleSubmit(submitZone)}
          >
            <div className="space-y-1 sm:col-span-2">
              <Label>Nombre</Label>
              <Input {...zoneForm.register("name")} />
            </div>
            <div className="space-y-1">
              <Label>Tipo</Label>
              <Input {...zoneForm.register("type")} />
            </div>
            <div className="space-y-1">
              <Label>Horario</Label>
              <Input {...zoneForm.register("schedule")} />
            </div>
            <div className="space-y-1">
              <Label>Criticidad (1-5)</Label>
              <Input type="number" min={1} max={5} {...zoneForm.register("criticality")} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Notas</Label>
              <Textarea rows={3} {...zoneForm.register("notes")} />
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setZoneDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">{editingZoneId ? "Guardar" : "Crear"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={assetDialogOpen} onOpenChange={setAssetDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Crear activo</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={assetForm.handleSubmit(submitAsset)}
          >
            <div className="space-y-1 sm:col-span-2">
              <Label>Nombre</Label>
              <Input {...assetForm.register("name")} />
            </div>
            <div className="space-y-1">
              <Label>Categoría</Label>
              <Input {...assetForm.register("category")} />
            </div>
            <div className="space-y-1">
              <Label>Dueño</Label>
              <Input {...assetForm.register("owner")} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Zona</Label>
              <Select
                value={assetForm.watch("zoneId") || ""}
                onValueChange={(v) => assetForm.setValue("zoneId", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="(Opcional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">(Sin zona)</SelectItem>
                  {zones.map((z) => (
                    <SelectItem key={z.id} value={z.id}>
                      {z.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Descripción</Label>
              <Textarea rows={3} {...assetForm.register("description")} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Dependencias (separadas por coma)</Label>
              <Input {...assetForm.register("dependencies")} placeholder="Red OT, Energía..." />
            </div>
            <div className="space-y-1">
              <Label>RTO (hrs)</Label>
              <Input type="number" min={0} {...assetForm.register("rtoHours")} />
            </div>
            <div className="space-y-1">
              <Label>RPO (hrs)</Label>
              <Input type="number" min={0} {...assetForm.register("rpoHours")} />
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setAssetDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Crear</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
