"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { MoreHorizontal, Plus } from "lucide-react"
import { toast } from "sonner"

import { useMockStore } from "@/lib/store/mock-store"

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"

const schema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  enabled: z.boolean().optional(),
})
type FormValues = z.infer<typeof schema>

export default function ControlsPage() {
  const data = useMockStore((s) => s.data)
  const createControl = useMockStore((s) => s.createControl)
  const updateControl = useMockStore((s) => s.updateControl)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", category: "", description: "", enabled: true },
  })

  const openCreate = () => {
    setEditingId(null)
    form.reset({ name: "", category: "", description: "", enabled: true })
    setDialogOpen(true)
  }

  const openEdit = (id: string) => {
    const c = data.controls.find((x) => x.id === id)
    if (!c) return
    setEditingId(id)
    form.reset({
      name: c.name,
      category: c.category,
      description: c.description,
      enabled: c.enabled,
    })
    setDialogOpen(true)
  }

  const onSubmit = (values: FormValues) => {
    if (editingId) {
      updateControl(editingId, {
        name: values.name,
        category: values.category,
        description: values.description,
        enabled: Boolean(values.enabled),
      })
      toast.success("Control actualizado.")
    } else {
      createControl({
        name: values.name,
        category: values.category,
        description: values.description,
        enabled: Boolean(values.enabled),
      })
      toast.success("Control creado.")
    }
    setDialogOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Catálogo de controles</h1>
          <p className="text-sm text-muted-foreground">
            Mock: CRUD simple de controles.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Crear control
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
                <TableHead>Activo</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Habilitado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.controls.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{c.category}</TableCell>
                  <TableCell className="max-w-[420px] truncate">{c.description}</TableCell>
                  <TableCell>
                    <Checkbox
                      checked={c.enabled}
                      onCheckedChange={(checked) =>
                        updateControl(c.id, { enabled: Boolean(checked) })
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(c.id)}>
                          Editar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {data.controls.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-sm text-muted-foreground">
                    No hay controles.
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
            <DialogTitle>{editingId ? "Editar control" : "Crear control"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Nombre</Label>
                <Input {...form.register("name")} />
              </div>
              <div className="space-y-1">
                <Label>Categoría</Label>
                <Input {...form.register("category")} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Descripción</Label>
              <Textarea rows={3} {...form.register("description")} />
            </div>
            <label className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="text-sm font-medium">Habilitado</div>
                <div className="text-xs text-muted-foreground">
                  Se usa como referencia en mitigaciones.
                </div>
              </div>
              <Checkbox
                checked={Boolean(form.watch("enabled"))}
                onCheckedChange={(checked) => form.setValue("enabled", Boolean(checked))}
              />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">{editingId ? "Guardar" : "Crear"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

