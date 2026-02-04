"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { MoreHorizontal, Plus, Search } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { useMockStore } from "@/lib/store/mock-store"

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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

const siteSchema = z.object({
  name: z.string().min(1, "Nombre requerido."),
  country: z.string().min(1, "País requerido."),
  city: z.string().min(1, "Ciudad requerida."),
  type: z.string().min(1, "Tipo requerido."),
  responsible: z.string().min(1, "Responsable requerido."),
  status: z.enum(["active", "inactive"]),
  address: z.string().min(1, "Dirección requerida."),
  contactName: z.string().min(1, "Contacto requerido."),
  contactEmail: z.string().email("Email inválido."),
  contactPhone: z.string().min(1, "Teléfono requerido."),
  contextText: z.string().optional(),
})

type SiteForm = z.infer<typeof siteSchema>

export default function SitesPage() {
  const router = useRouter()

  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)
  const createSite = useMockStore((s) => s.createSite)
  const updateSite = useMockStore((s) => s.updateSite)
  const duplicateSite = useMockStore((s) => s.duplicateSite)
  const toggleArchiveSite = useMockStore((s) => s.toggleArchiveSite)

  const [query, setQuery] = useState("")
  const [country, setCountry] = useState<string>("all")
  const [city, setCity] = useState<string>("all")
  const [type, setType] = useState<string>("all")
  const [status, setStatus] = useState<string>("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const form = useForm<SiteForm>({
    resolver: zodResolver(siteSchema),
    defaultValues: {
      name: "",
      country: "",
      city: "",
      type: "",
      responsible: "",
      status: "active",
      address: "",
      contactName: "",
      contactEmail: "",
      contactPhone: "",
      contextText: "",
    },
  })

  const orgSites = useMemo(
    () => data.sites.filter((s) => s.orgId === currentOrgId),
    [currentOrgId, data.sites]
  )

  const counts = useMemo(() => {
    const assetsBySite = new Map<string, number>()
    for (const a of data.assets) {
      assetsBySite.set(a.siteId, (assetsBySite.get(a.siteId) ?? 0) + 1)
    }
    const scenariosBySite = new Map<string, number>()
    for (const scn of data.scenarios) {
      scenariosBySite.set(scn.siteId, (scenariosBySite.get(scn.siteId) ?? 0) + 1)
    }
    return { assetsBySite, scenariosBySite }
  }, [data.assets, data.scenarios])

  const options = useMemo(() => {
    const countries = Array.from(new Set(orgSites.map((s) => s.country))).sort()
    const cities = Array.from(new Set(orgSites.map((s) => s.city))).sort()
    const types = Array.from(new Set(orgSites.map((s) => s.type))).sort()
    return { countries, cities, types }
  }, [orgSites])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return orgSites
      .filter((s) => (country === "all" ? true : s.country === country))
      .filter((s) => (city === "all" ? true : s.city === city))
      .filter((s) => (type === "all" ? true : s.type === type))
      .filter((s) => (status === "all" ? true : s.status === status))
      .filter((s) => (q ? s.name.toLowerCase().includes(q) : true))
  }, [city, country, orgSites, query, status, type])

  useEffect(() => {
    const usp = new URLSearchParams(window.location.search)
    if (usp.get("new") === "1") openCreate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openCreate = () => {
    setEditingId(null)
    form.reset({
      name: "",
      country: "",
      city: "",
      type: "",
      responsible: "",
      status: "active",
      address: "",
      contactName: "",
      contactEmail: "",
      contactPhone: "",
      contextText: "",
    })
    setDialogOpen(true)
  }

  const openEdit = (siteId: string) => {
    const site = orgSites.find((s) => s.id === siteId)
    if (!site) return
    setEditingId(siteId)
    form.reset({
      name: site.name,
      country: site.country,
      city: site.city,
      type: site.type,
      responsible: site.responsible,
      status: site.status,
      address: site.address,
      contactName: site.contact.name,
      contactEmail: site.contact.email,
      contactPhone: site.contact.phone,
      contextText: site.contextText ?? "",
    })
    setDialogOpen(true)
  }

  const onSubmit = (values: SiteForm) => {
    if (!currentOrgId) {
      toast.error("Selecciona una organización.")
      return
    }
    if (editingId) {
      updateSite(editingId, {
        name: values.name,
        country: values.country,
        city: values.city,
        type: values.type,
        responsible: values.responsible,
        status: values.status,
        address: values.address,
        contact: {
          name: values.contactName,
          email: values.contactEmail,
          phone: values.contactPhone,
        },
        contextText: values.contextText ?? "",
      })
      toast.success("Sitio actualizado.")
    } else {
      const id = createSite(currentOrgId, {
        name: values.name,
        country: values.country,
        city: values.city,
        type: values.type,
        responsible: values.responsible,
        status: values.status,
        address: values.address,
        contact: {
          name: values.contactName,
          email: values.contactEmail,
          phone: values.contactPhone,
        },
        contextText: values.contextText ?? "",
      })
      toast.success("Sitio creado.")
      router.push(`/sites/${id}`)
    }
    setDialogOpen(false)
  }

  const doDuplicate = (siteId: string) => {
    const id = duplicateSite(siteId)
    if (!id) return
    toast.success("Sitio duplicado (inactivo).")
    router.push(`/sites/${id}`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sitios</h1>
          <p className="text-sm text-muted-foreground">
            Listado, filtros y acciones CRUD (mock).
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Crear sitio
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-6">
          <div className="md:col-span-2">
            <Label>Búsqueda</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-2.5 size-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre…"
                className="pl-8"
              />
            </div>
          </div>

          <div>
            <Label>País</Label>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {options.countries.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Ciudad</Label>
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger>
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {options.cities.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Tipo</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {options.types.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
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
                <SelectItem value="active">Activo</SelectItem>
                <SelectItem value="inactive">Inactivo</SelectItem>
              </SelectContent>
            </Select>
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
                <TableHead>Nombre</TableHead>
                <TableHead>Ciudad</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Responsable</TableHead>
                <TableHead>#Activos</TableHead>
                <TableHead>#Escenarios</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((site) => (
                <TableRow key={site.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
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
                      <Link
                        href={`/sites/${site.id}`}
                        className="font-medium hover:underline"
                      >
                        {site.name}
                      </Link>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {site.country}
                    </div>
                  </TableCell>
                  <TableCell>{site.city}</TableCell>
                  <TableCell>{site.type}</TableCell>
                  <TableCell>{site.responsible}</TableCell>
                  <TableCell>{counts.assetsBySite.get(site.id) ?? 0}</TableCell>
                  <TableCell>
                    {counts.scenariosBySite.get(site.id) ?? 0}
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
                          <Link href={`/sites/${site.id}`}>Abrir detalle</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(site.id)}>
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => doDuplicate(site.id)}>
                          Duplicar
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => toggleArchiveSite(site.id)}>
                          {site.status === "active" ? "Archivar" : "Reactivar"}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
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
            <DialogTitle>{editingId ? "Editar sitio" : "Crear sitio"}</DialogTitle>
          </DialogHeader>

          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <div className="space-y-1">
              <Label>Nombre</Label>
              <Input {...form.register("name")} />
              {form.formState.errors.name?.message ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1">
              <Label>Estado</Label>
              <Select
                value={form.watch("status")}
                onValueChange={(v) => form.setValue("status", v as SiteForm["status"])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Activo</SelectItem>
                  <SelectItem value="inactive">Inactivo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>País</Label>
              <Input {...form.register("country")} />
            </div>
            <div className="space-y-1">
              <Label>Ciudad</Label>
              <Input {...form.register("city")} />
            </div>
            <div className="space-y-1">
              <Label>Tipo</Label>
              <Input {...form.register("type")} />
            </div>
            <div className="space-y-1">
              <Label>Responsable</Label>
              <Input {...form.register("responsible")} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Dirección</Label>
              <Input {...form.register("address")} />
            </div>
            <div className="space-y-1">
              <Label>Contacto</Label>
              <Input {...form.register("contactName")} placeholder="Nombre" />
            </div>
            <div className="space-y-1">
              <Label>Email contacto</Label>
              <Input {...form.register("contactEmail")} placeholder="email" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Teléfono contacto</Label>
              <Input {...form.register("contactPhone")} placeholder="+52 ..." />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Contexto situacional actual</Label>
              <Textarea rows={3} {...form.register("contextText")} />
            </div>

            <DialogFooter className="sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                {editingId ? "Guardar cambios" : "Crear"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
