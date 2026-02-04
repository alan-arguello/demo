"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { carverBand, carverTotal, formatScenarioPreview } from "@/lib/domain/carver"
import type { CarverScores, MitigationStatus } from "@/lib/domain/types"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"

const scoreKeys: Array<keyof CarverScores> = ["c", "a", "r", "v", "e", "rec"]

const scoreLabel: Record<keyof CarverScores, string> = {
  c: "C (Criticalidad)",
  a: "A (Accesibilidad)",
  r: "R (Recuperabilidad)",
  v: "V (Vulnerabilidad)",
  e: "E (Efecto)",
  rec: "Rec (Reconocibilidad)",
}

const defaultScores: CarverScores = { c: 5, a: 5, r: 5, v: 5, e: 5, rec: 5 }

const actionSchema = z.object({
  title: z.string().min(1),
  horizon: z.enum(["30", "60", "90"]),
  dueDate: z.string().min(1),
  status: z.enum(["todo", "doing", "done"]).optional(),
  controlId: z.string().optional(),
})
type ActionForm = z.infer<typeof actionSchema>

export default function ScenarioDetailPage({
  params,
}: {
  params: { scenarioId: string }
}) {
  const { scenarioId } = params

  const data = useMockStore((s) => s.data)
  const attachEvidence = useMockStore((s) => s.attachEvidence)
  const saveCarverEvaluation = useMockStore((s) => s.saveCarverEvaluation)
  const createMitigationAction = useMockStore((s) => s.createMitigationAction)
  const updateMitigationStatus = useMockStore((s) => s.updateMitigationStatus)
  const deleteMitigationAction = useMockStore((s) => s.deleteMitigationAction)

  const scenario = data.scenarios.find((s) => s.id === scenarioId) ?? null
  const site = scenario
    ? data.sites.find((s) => s.id === scenario.siteId) ?? null
    : null
  const asset = scenario
    ? data.assets.find((a) => a.id === scenario.assetId) ?? null
    : null
  const threat = scenario
    ? data.threats.find((t) => t.id === scenario.threatId) ?? null
    : null

  const evalInherent = scenario
    ? getLatestCarverEvaluation(data, scenario.id, "inherent")
    : null
  const evalResidual = scenario
    ? getLatestCarverEvaluation(data, scenario.id, "residual")
    : null

  const [inhScores, setInhScores] = useState<CarverScores>(
    evalInherent?.scores ?? defaultScores
  )
  const [resScores, setResScores] = useState<CarverScores>(
    evalResidual?.scores ?? defaultScores
  )
  const [inhNotes, setInhNotes] = useState(evalInherent?.notes ?? "")
  const [resNotes, setResNotes] = useState(evalResidual?.notes ?? "")

  const inhTotal = carverTotal(inhScores)
  const resTotal = carverTotal(resScores)
  const inhBand = carverBand(inhTotal)
  const resBand = carverBand(resTotal)

  const evidences = useMemo(
    () =>
      data.evidences.filter(
        (e) => e.entityType === "scenario" && e.entityId === scenarioId
      ),
    [data.evidences, scenarioId]
  )

  const actions = useMemo(
    () => data.actions.filter((a) => a.scenarioId === scenarioId),
    [data.actions, scenarioId]
  )

  const [actionOpen, setActionOpen] = useState(false)
  const actionForm = useForm<ActionForm>({
    resolver: zodResolver(actionSchema),
    defaultValues: {
      title: "",
      horizon: "30",
      dueDate: new Date().toISOString().slice(0, 10),
      status: "todo",
      controlId: "",
    },
  })

  if (!scenario) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Escenario no encontrado</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            El escenario <span className="font-mono">{scenarioId}</span> no existe.
          </p>
          <Button asChild variant="outline">
            <Link href="/scenarios">Volver a escenarios</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  const preview = formatScenarioPreview({
    situationalContext: scenario.situationalContext,
    event: scenario.event,
    operationalImpact: scenario.operationalImpact,
    legalImpact: scenario.legalImpact,
    financialImpact: scenario.financialImpact,
  })

  const updateScore = (
    kind: "inherent" | "residual",
    key: keyof CarverScores,
    value: number
  ) => {
    if (kind === "inherent") {
      setInhScores((s) => ({ ...s, [key]: value }))
    } else {
      setResScores((s) => ({ ...s, [key]: value }))
    }
  }

  const saveInherent = () => {
    saveCarverEvaluation(scenarioId, "inherent", inhScores, inhNotes || undefined)
    toast.success("Evaluación inherente guardada.")
  }

  const saveResidual = () => {
    saveCarverEvaluation(scenarioId, "residual", resScores, resNotes || undefined)
    toast.success("Evaluación residual guardada.")
  }

  const addEvidence = (file: File) => {
    attachEvidence({
      entityType: "scenario",
      entityId: scenarioId,
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
    })
    toast.success("Evidencia adjuntada (metadata).")
  }

  const submitAction = (values: ActionForm) => {
    createMitigationAction({
      scenarioId,
      title: values.title,
      horizon: Number(values.horizon) as 30 | 60 | 90,
      dueDate: new Date(values.dueDate).toISOString(),
      status: (values.status ?? "todo") as MitigationStatus,
      controlId: values.controlId || undefined,
    })
    toast.success("Acción creada.")
    setActionOpen(false)
    actionForm.reset({
      title: "",
      horizon: values.horizon,
      dueDate: values.dueDate,
      status: "todo",
      controlId: "",
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {asset?.name ?? "Escenario"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {site?.name ?? "Sitio"} · {threat?.name ?? "Amenaza"} ·{" "}
            <span className="font-mono">{scenarioId}</span>
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline">
            <Link href={`/sites/${scenario.siteId}`}>Ver sitio</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/plans/30-60-90">Ver plan 30/60/90</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Vista previa</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-md border bg-muted/30 p-4 text-sm leading-6">
            {preview}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">IC inherente</div>
              <div className="mt-1 flex items-center gap-2">
                <div className="text-lg font-semibold">{evalInherent?.total ?? "—"}</div>
                {evalInherent ? (
                  <Badge className={getCarverBandBadgeClasses(evalInherent.band)}>
                    {evalInherent.band}
                  </Badge>
                ) : (
                  <Badge variant="outline">Pendiente</Badge>
                )}
              </div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">IC residual</div>
              <div className="mt-1 flex items-center gap-2">
                <div className="text-lg font-semibold">{evalResidual?.total ?? "—"}</div>
                {evalResidual ? (
                  <Badge className={getCarverBandBadgeClasses(evalResidual.band)}>
                    {evalResidual.band}
                  </Badge>
                ) : (
                  <Badge variant="outline">—</Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Formulario CARVER (IC inherente)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {scoreKeys.map((k) => (
                <div key={k} className="space-y-1">
                  <Label>{scoreLabel[k]}</Label>
                  <Select
                    value={String(inhScores[k])}
                    onValueChange={(v) => updateScore("inherent", k, Number(v))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="text-sm">
                Total: <span className="font-semibold">{inhTotal}</span>
              </div>
              <Badge className={getCarverBandBadgeClasses(inhBand)}>{inhBand}</Badge>
            </div>

            <div className="space-y-1">
              <Label>Notas (opcional)</Label>
              <Textarea rows={3} value={inhNotes} onChange={(e) => setInhNotes(e.target.value)} />
            </div>

            <Button onClick={saveInherent}>Guardar IC inherente</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Re-evaluación residual</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {scoreKeys.map((k) => (
                <div key={k} className="space-y-1">
                  <Label>{scoreLabel[k]}</Label>
                  <Select
                    value={String(resScores[k])}
                    onValueChange={(v) => updateScore("residual", k, Number(v))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="text-sm">
                Total: <span className="font-semibold">{resTotal}</span>
              </div>
              <Badge className={getCarverBandBadgeClasses(resBand)}>{resBand}</Badge>
            </div>

            <div className="space-y-1">
              <Label>Notas (opcional)</Label>
              <Textarea rows={3} value={resNotes} onChange={(e) => setResNotes(e.target.value)} />
            </div>

            <Button variant="outline" onClick={saveResidual}>
              Guardar IC residual
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Evidencias</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Adjuntar evidencia</Label>
              <Input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  addEvidence(file)
                }}
              />
              <p className="text-xs text-muted-foreground">
                Se guarda solo metadata (no archivos reales).
              </p>
            </div>
            <Separator />
            <div className="space-y-2">
              {evidences.map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-md border p-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{e.filename}</div>
                    <div className="text-xs text-muted-foreground">
                      {Math.round(e.size / 1024)} KB · {e.mimeType}
                    </div>
                  </div>
                  <Badge variant="outline">{new Date(e.addedAt).toLocaleDateString()}</Badge>
                </div>
              ))}
              {evidences.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin evidencias.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Mitigación</CardTitle>
            <Button variant="outline" onClick={() => setActionOpen(true)}>
              <Plus className="size-4" />
              Agregar acción
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {actions.map((a) => (
              <div key={a.id} className="rounded-md border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{a.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {a.horizon} días · vence {new Date(a.dueDate).toLocaleDateString()}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteMitigationAction(a.id)}
                    title="Eliminar"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <Select
                    value={a.status}
                    onValueChange={(v) => updateMitigationStatus(a.id, v as MitigationStatus)}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todo">To do</SelectItem>
                      <SelectItem value="doing">Doing</SelectItem>
                      <SelectItem value="done">Done</SelectItem>
                    </SelectContent>
                  </Select>
                  <Badge variant="outline">{a.status}</Badge>
                </div>
              </div>
            ))}
            {actions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Sin acciones definidas.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Dialog open={actionOpen} onOpenChange={setActionOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Agregar acción (30/60/90)</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={actionForm.handleSubmit(submitAction)}>
            <div className="space-y-1">
              <Label>Título</Label>
              <Input {...actionForm.register("title")} placeholder="Acción de mitigación…" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Horizonte</Label>
                <Select
                  value={actionForm.watch("horizon")}
                  onValueChange={(v) => actionForm.setValue("horizon", v as ActionForm["horizon"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30</SelectItem>
                    <SelectItem value="60">60</SelectItem>
                    <SelectItem value="90">90</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Fecha límite</Label>
                <Input type="date" {...actionForm.register("dueDate")} />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Status</Label>
                <Select
                  value={actionForm.watch("status") ?? "todo"}
                  onValueChange={(v) =>
                    actionForm.setValue("status", v as ActionForm["status"])
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To do</SelectItem>
                    <SelectItem value="doing">Doing</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Control (opcional)</Label>
                <Select
                  value={actionForm.watch("controlId") || ""}
                  onValueChange={(v) => actionForm.setValue("controlId", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="(Ninguno)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">(Ninguno)</SelectItem>
                    {data.controls.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setActionOpen(false)}>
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
