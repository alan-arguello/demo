"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Plus, Wand2 } from "lucide-react"
import { toast } from "sonner"

import { formatScenarioPreview } from "@/lib/domain/carver"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"

const schema = z.object({
  siteId: z.string().min(1, "Sitio requerido."),
  assetId: z.string().min(1, "Activo requerido."),
  threatId: z.string().min(1, "Amenaza requerida."),
  situationalContext: z.string().min(1, "Contexto requerido."),
  event: z.string().min(1, "Evento requerido."),
  operationalImpact: z.string().min(1, "Impacto operativo requerido."),
  legalImpact: z.string().optional(),
  financialImpact: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

type EvidenceMeta = { filename: string; mimeType: string; size: number }

export default function ScenarioBuilderPage() {
  const router = useRouter()

  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)
  const createScenario = useMockStore((s) => s.createScenario)
  const createScenariosBulk = useMockStore((s) => s.createScenariosBulk)
  const attachEvidence = useMockStore((s) => s.attachEvidence)

  const orgSites = useMemo(
    () => data.sites.filter((s) => s.orgId === currentOrgId && s.status === "active"),
    [currentOrgId, data.sites]
  )

  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkAssetIds, setBulkAssetIds] = useState<Record<string, boolean>>({})

  const [evidence, setEvidence] = useState<EvidenceMeta[]>([])

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      siteId: "",
      assetId: "",
      threatId: "",
      situationalContext: "",
      event: "",
      operationalImpact: "",
      legalImpact: "",
      financialImpact: "",
    },
  })

  const siteId = form.watch("siteId")
  const assetId = form.watch("assetId")
  const threatId = form.watch("threatId")
  const situationalContext = form.watch("situationalContext")
  const event = form.watch("event")
  const operationalImpact = form.watch("operationalImpact")
  const legalImpact = form.watch("legalImpact")
  const financialImpact = form.watch("financialImpact")

  const siteAssets = useMemo(
    () => data.assets.filter((a) => a.siteId === siteId),
    [data.assets, siteId]
  )

  const siteThreats = useMemo(() => {
    if (!siteId) return []
    return data.threats
      .filter((t) => (t.activeBySite[siteId] ?? true) === true)
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [data.threats, siteId])

  useEffect(() => {
    const usp = new URLSearchParams(window.location.search)
    const qsSite = usp.get("siteId")
    const qsAsset = usp.get("assetId")
    if (qsSite) form.setValue("siteId", qsSite)
    if (qsAsset) form.setValue("assetId", qsAsset)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // When site changes, clear dependent selectors if they no longer match
    const hasAsset = siteAssets.some((a) => a.id === assetId)
    if (assetId && !hasAsset) form.setValue("assetId", "")

    const hasThreat = siteThreats.some((t) => t.id === threatId)
    if (threatId && !hasThreat) form.setValue("threatId", "")
  }, [assetId, form, siteAssets, siteThreats, threatId])

  const preview = useMemo(
    () =>
      formatScenarioPreview({
        situationalContext,
        event,
        operationalImpact,
        legalImpact: legalImpact || undefined,
        financialImpact: financialImpact || undefined,
      }),
    [event, financialImpact, legalImpact, operationalImpact, situationalContext]
  )

  const addEvidence = (file: File) => {
    setEvidence((prev) => [
      ...prev,
      {
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
      },
    ])
  }

  const removeEvidence = (idx: number) => {
    setEvidence((prev) => prev.filter((_, i) => i !== idx))
  }

  const onSubmit = async (values: FormValues) => {
    const id = createScenario(values)
    for (const ev of evidence) {
      attachEvidence({ entityType: "scenario", entityId: id, ...ev })
    }
    toast.success("Escenario creado.")
    router.push(`/scenarios/${id}`)
  }

  const toggleBulk = (id: string, checked: boolean) => {
    setBulkAssetIds((prev) => ({ ...prev, [id]: checked }))
  }

  const runBulk = () => {
    const selected = Object.entries(bulkAssetIds)
      .filter(([, v]) => v)
      .map(([id]) => id)

    if (selected.length === 0) {
      toast.error("Selecciona al menos un activo.")
      return
    }
    if (!siteId || !threatId) {
      toast.error("Selecciona sitio y amenaza.")
      return
    }

    const base = form.getValues()
    const inputs = selected.map((assetId) => ({
      siteId,
      assetId,
      threatId,
      situationalContext: base.situationalContext,
      event: base.event,
      operationalImpact: base.operationalImpact,
      legalImpact: base.legalImpact || undefined,
      financialImpact: base.financialImpact || undefined,
    }))
    const ids = createScenariosBulk(inputs)
    toast.success(`Creado en lote: ${ids.length} escenarios.`)
    setBulkOpen(false)
    router.push("/scenarios")
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Constructor de escenarios
          </h1>
          <p className="text-sm text-muted-foreground">
            Crea escenarios con vista previa en formato “Dado…, ocurre…, afecta…”.
          </p>
        </div>
        <Button variant="outline" onClick={() => setBulkOpen(true)}>
          <Wand2 className="size-4" />
          Crear en lote (opcional)
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Datos</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-3">
                  <Label>Sitio</Label>
                  <Select
                    value={form.watch("siteId")}
                    onValueChange={(v) => form.setValue("siteId", v)}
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
                      {orgSites.length === 0 ? (
                        <SelectItem value="__none" disabled>
                          No hay sitios activos
                        </SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label>Activo</Label>
                  <Select
                    value={form.watch("assetId")}
                    onValueChange={(v) => form.setValue("assetId", v)}
                    disabled={!siteId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={siteId ? "Selecciona" : "Selecciona sitio"} />
                    </SelectTrigger>
                    <SelectContent>
                      {siteAssets.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name}
                        </SelectItem>
                      ))}
                      {siteAssets.length === 0 ? (
                        <SelectItem value="__none" disabled>
                          Sin activos
                        </SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label>Amenaza</Label>
                  <Select
                    value={form.watch("threatId")}
                    onValueChange={(v) => form.setValue("threatId", v)}
                    disabled={!siteId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={siteId ? "Selecciona" : "Selecciona sitio"} />
                    </SelectTrigger>
                    <SelectContent>
                      {siteThreats.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                      {siteThreats.length === 0 ? (
                        <SelectItem value="__none" disabled>
                          Sin amenazas activas
                        </SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Contexto situacional (obligatorio)</Label>
                <Textarea rows={3} {...form.register("situationalContext")} />
              </div>

              <div className="space-y-1">
                <Label>Evento (obligatorio)</Label>
                <Textarea rows={2} {...form.register("event")} />
              </div>

              <div className="space-y-1">
                <Label>Impacto operativo (obligatorio)</Label>
                <Textarea rows={2} {...form.register("operationalImpact")} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Impacto legal (opcional)</Label>
                  <Input {...form.register("legalImpact")} />
                </div>
                <div className="space-y-1">
                  <Label>Impacto financiero (opcional)</Label>
                  <Input {...form.register("financialImpact")} />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Evidencias (opcional)</Label>
                <Input
                  type="file"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    addEvidence(file)
                    e.currentTarget.value = ""
                  }}
                />
                {evidence.length > 0 ? (
                  <div className="space-y-2">
                    {evidence.map((e, idx) => (
                      <div
                        key={`${e.filename}-${idx}`}
                        className="flex items-center justify-between rounded-md border p-3"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{e.filename}</div>
                          <div className="text-xs text-muted-foreground">
                            {Math.round(e.size / 1024)} KB · {e.mimeType}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeEvidence(idx)}
                        >
                          Quitar
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Sin evidencias.</p>
                )}
              </div>

              <Separator />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Button type="submit">
                  <Plus className="size-4" />
                  Crear escenario
                </Button>
                <Button asChild variant="outline">
                  <Link href="/scenarios">Ir a escenarios</Link>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vista previa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border bg-muted/30 p-4 text-sm leading-6">
              {preview}
            </div>
            <p className="text-xs text-muted-foreground">
              Tip: desactiva amenazas por sitio en{" "}
              <Link className="underline underline-offset-4" href="/threats">
                Amenazas
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Crear escenarios en lote</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Se crea un escenario por activo seleccionado usando el mismo contexto/evento/impactos.
            </p>
            <div className="rounded-md border p-3">
              <div className="text-sm font-medium">Activos del sitio</div>
              <div className="mt-2 max-h-72 space-y-2 overflow-auto pr-2">
                {siteAssets.map((a) => (
                  <label
                    key={a.id}
                    className="flex cursor-pointer items-center justify-between rounded-md border p-3"
                  >
                    <div>
                      <div className="text-sm font-medium">{a.name}</div>
                      <div className="text-xs text-muted-foreground">{a.category}</div>
                    </div>
                    <Checkbox
                      checked={Boolean(bulkAssetIds[a.id])}
                      onCheckedChange={(checked) => toggleBulk(a.id, Boolean(checked))}
                    />
                  </label>
                ))}
                {siteAssets.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No hay activos.</p>
                ) : null}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={runBulk}>Crear en lote</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
