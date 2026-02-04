"use client"

import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { MoreHorizontal, Plus, Settings2 } from "lucide-react"
import { toast } from "sonner"

import { useMockStore } from "@/lib/store/mock-store"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"

const threatSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  description: z.string().min(1),
  categories: z.string().optional(),
})
type ThreatForm = z.infer<typeof threatSchema>

export default function ThreatsPage() {
  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)
  const createThreat = useMockStore((s) => s.createThreat)
  const updateThreat = useMockStore((s) => s.updateThreat)
  const setThreatActiveForSite = useMockStore((s) => s.setThreatActiveForSite)

  const orgSites = useMemo(
    () => data.sites.filter((s) => s.orgId === currentOrgId),
    [currentOrgId, data.sites]
  )

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingThreatId, setEditingThreatId] = useState<string | null>(null)
  const [activationOpen, setActivationOpen] = useState(false)
  const [activationThreatId, setActivationThreatId] = useState<string | null>(null)

  const form = useForm<ThreatForm>({
    resolver: zodResolver(threatSchema),
    defaultValues: { name: "", type: "", description: "", categories: "" },
  })

  const openCreate = () => {
    setEditingThreatId(null)
    form.reset({ name: "", type: "", description: "", categories: "" })
    setDialogOpen(true)
  }

  const openEdit = (id: string) => {
    const t = data.threats.find((x) => x.id === id)
    if (!t) return
    setEditingThreatId(id)
    form.reset({
      name: t.name,
      type: t.type,
      description: t.description,
      categories: t.categories.join(", "),
    })
    setDialogOpen(true)
  }

  const openActivation = (id: string) => {
    setActivationThreatId(id)
    setActivationOpen(true)
  }

  const onSubmit = (values: ThreatForm) => {
    const categories = (values.categories ?? "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)

    if (editingThreatId) {
      updateThreat(editingThreatId, {
        name: values.name,
        type: values.type,
        description: values.description,
        categories,
      })
      toast.success("Amenaza actualizada.")
    } else {
      createThreat({
        name: values.name,
        type: values.type,
        description: values.description,
        categories,
      })
      toast.success("Amenaza creada.")
    }
    setDialogOpen(false)
  }

  const activationThreat =
    activationThreatId
      ? data.threats.find((t) => t.id === activationThreatId) ?? null
      : null

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Amenazas</h1>
          <p className="text-sm text-muted-foreground">
            Catálogo: crear/editar y activar/desactivar por sitio.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Crear amenaza
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Listado</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Categorías</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.threats.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell>{t.type}</TableCell>
                  <TableCell className="max-w-[420px] truncate">
                    {t.description}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {t.categories.map((c) => (
                        <Badge key={c} variant="outline">
                          {c}
                        </Badge>
                      ))}
                      {t.categories.length === 0 ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(t.id)}>
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openActivation(t.id)}>
                          <Settings2 className="size-4" />
                          Activar por sitio
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {data.threats.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-sm text-muted-foreground">
                    No hay amenazas.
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
              {editingThreatId ? "Editar amenaza" : "Crear amenaza"}
            </DialogTitle>
          </DialogHeader>
          <form className="grid gap-3" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Nombre</Label>
                <Input {...form.register("name")} />
              </div>
              <div className="space-y-1">
                <Label>Tipo</Label>
                <Input {...form.register("type")} placeholder="Ciber / Físico / Operativo" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Descripción</Label>
              <Textarea rows={3} {...form.register("description")} />
            </div>
            <div className="space-y-1">
              <Label>Categorías (coma)</Label>
              <Input {...form.register("categories")} placeholder="OT, red, identidad" />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">{editingThreatId ? "Guardar" : "Crear"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={activationOpen} onOpenChange={setActivationOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Activar/desactivar por sitio</DialogTitle>
          </DialogHeader>
          {activationThreat ? (
            <div className="space-y-3">
              <div className="rounded-md border p-3">
                <div className="font-medium">{activationThreat.name}</div>
                <div className="text-xs text-muted-foreground">{activationThreat.id}</div>
              </div>
              <Separator />
              <div className="space-y-2">
                {orgSites.map((s) => {
                  const active = activationThreat.activeBySite[s.id] ?? true
                  return (
                    <label
                      key={s.id}
                      className="flex cursor-pointer items-center justify-between rounded-md border p-3"
                    >
                      <div>
                        <div className="text-sm font-medium">{s.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.city}, {s.country}
                        </div>
                      </div>
                      <Checkbox
                        checked={active}
                        onCheckedChange={(checked) =>
                          setThreatActiveForSite(
                            activationThreat.id,
                            s.id,
                            Boolean(checked)
                          )
                        }
                      />
                    </label>
                  )
                })}
                {orgSites.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No hay sitios en esta organización.
                  </p>
                ) : null}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setActivationOpen(false)}>
                  Cerrar
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Selecciona una amenaza.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

