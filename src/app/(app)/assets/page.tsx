"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Download, MoreHorizontal, Plus, Upload } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { downloadTextFile, parseCsv, toCsv } from "@/lib/csv"
import { useMockStore } from "@/lib/store/mock-store"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { Textarea } from "@/components/ui/textarea"

const assetSchema = z.object({
  siteId: z.string().min(1, "Sitio requerido."),
  zoneId: z.string().optional(),
  name: z.string().min(1, "Nombre requerido."),
  category: z.string().min(1, "Categoría requerida."),
  owner: z.string().min(1, "Dueño requerido."),
  description: z.string().min(1, "Descripción requerida."),
  dependencies: z.string().optional(),
  rtoHours: z.string().optional(),
  rpoHours: z.string().optional(),
})

type AssetForm = z.infer<typeof assetSchema>

export default function AssetsPage() {
  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)
  const createAsset = useMockStore((s) => s.createAsset)
  const updateAsset = useMockStore((s) => s.updateAsset)

  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  const [zone, setZone] = useState("all")
  const [owner, setOwner] = useState("")
  const [siteFilter, setSiteFilter] = useState("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null)

  const [importOpen, setImportOpen] = useState(false)
  const [importSiteId, setImportSiteId] = useState<string>("")
  const [importing, setImporting] = useState(false)

  const orgSites = useMemo(
    () => data.sites.filter((s) => s.orgId === currentOrgId),
    [currentOrgId, data.sites]
  )
  const siteIds = useMemo(() => new Set(orgSites.map((s) => s.id)), [orgSites])
  const orgAssets = useMemo(
    () => data.assets.filter((a) => siteIds.has(a.siteId)),
    [data.assets, siteIds]
  )
  const orgZones = useMemo(
    () => data.zones.filter((z) => siteIds.has(z.siteId)),
    [data.zones, siteIds]
  )

  const siteById = useMemo(
    () => new Map(orgSites.map((s) => [s.id, s])),
    [orgSites]
  )
  const zoneById = useMemo(
    () => new Map(orgZones.map((z) => [z.id, z])),
    [orgZones]
  )

  const options = useMemo(() => {
    const categories = Array.from(new Set(orgAssets.map((a) => a.category))).sort()
    const zones = Array.from(new Set(orgZones.map((z) => z.name))).sort()
    const owners = Array.from(new Set(orgAssets.map((a) => a.owner))).sort()
    return { categories, zones, owners }
  }, [orgAssets, orgZones])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const ownerQ = owner.trim().toLowerCase()

    return orgAssets
      .filter((a) => (siteFilter === "all" ? true : a.siteId === siteFilter))
      .filter((a) => (category === "all" ? true : a.category === category))
      .filter((a) => {
        if (zone === "all") return true
        const zoneName = a.zoneId ? zoneById.get(a.zoneId)?.name : ""
        return zoneName === zone
      })
      .filter((a) => (ownerQ ? a.owner.toLowerCase().includes(ownerQ) : true))
      .filter((a) => (q ? a.name.toLowerCase().includes(q) : true))
  }, [category, orgAssets, owner, query, siteFilter, zone, zoneById])

  const form = useForm<AssetForm>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      siteId: orgSites[0]?.id ?? "",
      zoneId: "",
      name: "",
      category: "",
      owner: "",
      description: "",
      dependencies: "",
      rtoHours: "",
      rpoHours: "",
    },
  })

  const openCreate = () => {
    setEditingAssetId(null)
    form.reset({
      siteId: orgSites[0]?.id ?? "",
      zoneId: "",
      name: "",
      category: "",
      owner: "",
      description: "",
      dependencies: "",
      rtoHours: "",
      rpoHours: "",
    })
    setDialogOpen(true)
  }

  const openEdit = (assetId: string) => {
    const asset = orgAssets.find((a) => a.id === assetId)
    if (!asset) return
    setEditingAssetId(assetId)
    form.reset({
      siteId: asset.siteId,
      zoneId: asset.zoneId ?? "",
      name: asset.name,
      category: asset.category,
      owner: asset.owner,
      description: asset.description,
      dependencies: asset.dependencies.join(", "),
      rtoHours: asset.rtoHours === undefined ? "" : String(asset.rtoHours),
      rpoHours: asset.rpoHours === undefined ? "" : String(asset.rpoHours),
    })
    setDialogOpen(true)
  }

  const onSubmit = (values: AssetForm) => {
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

    const payload = {
      name: values.name,
      category: values.category,
      owner: values.owner,
      zoneId: values.zoneId || undefined,
      description: values.description,
      dependencies: deps,
      rtoHours: parseOptionalInt(values.rtoHours),
      rpoHours: parseOptionalInt(values.rpoHours),
    }

    if (editingAssetId) {
      updateAsset(editingAssetId, payload)
      toast.success("Activo actualizado.")
    } else {
      createAsset(values.siteId, { ...payload, existingControls: [] })
      toast.success("Activo creado.")
    }
    setDialogOpen(false)
  }

  const downloadTemplate = () => {
    const headers = [
      "name",
      "category",
      "owner",
      "zoneName",
      "description",
      "dependencies",
      "rtoHours",
      "rpoHours",
    ]
    const rows = [
      [
        "Servidor de respaldos",
        "TI",
        "Infra TI",
        "Centro de datos",
        "Servidor para backups.",
        "Red corporativa; Energía",
        "12",
        "4",
      ],
    ]
    downloadTextFile({
      filename: "plantilla_activos.csv",
      content: toCsv(headers, rows),
      mimeType: "text/csv;charset=utf-8",
    })
  }

  const doImportFile = async (file: File) => {
    if (!importSiteId) {
      toast.error("Selecciona un sitio para importar.")
      return
    }
    setImporting(true)
    try {
      const text = await file.text()
      const rows = parseCsv(text)
      if (rows.length < 2) {
        toast.error("CSV vacío.")
        return
      }

      const header = rows[0].map((h) => h.trim())
      const idx = (key: string) => header.findIndex((h) => h === key)

      const iName = idx("name")
      const iCategory = idx("category")
      const iOwner = idx("owner")
      const iZone = idx("zoneName")
      const iDesc = idx("description")
      const iDeps = idx("dependencies")
      const iRto = idx("rtoHours")
      const iRpo = idx("rpoHours")

      if (iName === -1 || iCategory === -1 || iOwner === -1) {
        toast.error("CSV inválido: requiere columnas name, category, owner.")
        return
      }

      const zonesForSite = data.zones.filter((z) => z.siteId === importSiteId)
      const zoneByName = new Map(
        zonesForSite.map((z) => [z.name.toLowerCase(), z.id])
      )

      let created = 0
      for (const row of rows.slice(1)) {
        const name = String(row[iName] ?? "").trim()
        const category = String(row[iCategory] ?? "").trim()
        const owner = String(row[iOwner] ?? "").trim()
        if (!name || !category || !owner) continue

        const zoneName = iZone === -1 ? "" : String(row[iZone] ?? "").trim()
        const zoneId = zoneName
          ? zoneByName.get(zoneName.toLowerCase()) ?? undefined
          : undefined

        const description =
          iDesc === -1 ? "Importado desde CSV." : String(row[iDesc] ?? "").trim()
        const deps =
          iDeps === -1
            ? []
            : String(row[iDeps] ?? "")
                .split(/[;,]/)
                .map((x) => x.trim())
                .filter(Boolean)

        const rto = iRto === -1 ? undefined : Number(row[iRto])
        const rpo = iRpo === -1 ? undefined : Number(row[iRpo])

        createAsset(importSiteId, {
          name,
          category,
          owner,
          zoneId,
          description: description || "Importado desde CSV.",
          dependencies: deps,
          rtoHours: Number.isFinite(rto) ? rto : undefined,
          rpoHours: Number.isFinite(rpo) ? rpo : undefined,
          existingControls: [],
        })
        created++
      }

      toast.success(`Importación lista: ${created} activos creados.`)
      setImportOpen(false)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Activos</h1>
          <p className="text-sm text-muted-foreground">
            Listado global por organización (mock).
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="size-4" />
            Importar CSV (opcional)
          </Button>
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            Crear activo
          </Button>
        </div>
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
              placeholder="Buscar por nombre…"
            />
          </div>
          <div>
            <Label>Sitio</Label>
            <Select value={siteFilter} onValueChange={setSiteFilter}>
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
            <Label>Categoría</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {options.categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Zona</Label>
            <Select value={zone} onValueChange={setZone}>
              <SelectTrigger>
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {options.zones.map((zname) => (
                  <SelectItem key={zname} value={zname}>
                    {zname}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Dueño</Label>
            <Input
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Filtrar…"
            />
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
                <TableHead>Activo</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Dueño</TableHead>
                <TableHead>Zona</TableHead>
                <TableHead>Dependencias</TableHead>
                <TableHead>RTO/RPO</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((a) => {
                const zoneName = a.zoneId ? zoneById.get(a.zoneId)?.name : "—"
                const siteName = siteById.get(a.siteId)?.name ?? a.siteId
                return (
                  <TableRow key={a.id}>
                    <TableCell>
                      <div className="font-medium">
                        <Link href={`/assets/${a.id}`} className="hover:underline">
                          {a.name}
                        </Link>
                      </div>
                      <div className="text-xs text-muted-foreground">{siteName}</div>
                    </TableCell>
                    <TableCell>{a.category}</TableCell>
                    <TableCell>{a.owner}</TableCell>
                    <TableCell>{zoneName}</TableCell>
                    <TableCell className="max-w-[260px] truncate">
                      {a.dependencies.join(", ") || "—"}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "rounded-md border px-2 py-1 text-xs text-muted-foreground"
                        )}
                      >
                        {a.rtoHours ?? "—"} / {a.rpoHours ?? "—"} hrs
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/assets/${a.id}`}>Ver detalle</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(a.id)}>
                            Editar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-sm text-muted-foreground">
                    Sin resultados.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingAssetId ? "Editar activo" : "Crear activo"}
            </DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <div className="space-y-1 sm:col-span-2">
              <Label>Sitio</Label>
              <Select
                value={form.watch("siteId")}
                onValueChange={(v) => form.setValue("siteId", v)}
                disabled={Boolean(editingAssetId)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona" />
                </SelectTrigger>
                <SelectContent>
                  {orgSites.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Nombre</Label>
              <Input {...form.register("name")} />
            </div>
            <div className="space-y-1">
              <Label>Categoría</Label>
              <Input {...form.register("category")} />
            </div>
            <div className="space-y-1">
              <Label>Dueño</Label>
              <Input {...form.register("owner")} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Zona</Label>
              <Select
                value={form.watch("zoneId") || ""}
                onValueChange={(v) => form.setValue("zoneId", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="(Opcional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">(Sin zona)</SelectItem>
                  {orgZones
                    .filter((z) => z.siteId === form.watch("siteId"))
                    .map((z) => (
                      <SelectItem key={z.id} value={z.id}>
                        {z.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Descripción</Label>
              <Textarea rows={3} {...form.register("description")} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Dependencias (coma o ;)</Label>
              <Input {...form.register("dependencies")} placeholder="Red; Energía" />
            </div>
            <div className="space-y-1">
              <Label>RTO (hrs)</Label>
              <Input type="number" min={0} {...form.register("rtoHours")} />
            </div>
            <div className="space-y-1">
              <Label>RPO (hrs)</Label>
              <Input type="number" min={0} {...form.register("rpoHours")} />
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">{editingAssetId ? "Guardar" : "Crear"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Importar activos (CSV)</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Sitio destino</Label>
              <Select value={importSiteId} onValueChange={setImportSiteId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona" />
                </SelectTrigger>
                <SelectContent>
                  {orgSites.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Archivo</Label>
              <Input
                type="file"
                accept=".csv,text/csv"
                disabled={importing}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  void doImportFile(file)
                }}
              />
              <p className="text-xs text-muted-foreground">
                Columns: name, category, owner, zoneName, description, dependencies, rtoHours, rpoHours.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="size-4" />
              Descargar plantilla
            </Button>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
