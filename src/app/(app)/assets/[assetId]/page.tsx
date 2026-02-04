"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { useMockStore } from "@/lib/store/mock-store"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

export default function AssetDetailPage({
  params,
}: {
  params: { assetId: string }
}) {
  const { assetId } = params

  const data = useMockStore((s) => s.data)
  const addAssetControl = useMockStore((s) => s.addAssetControl)
  const toggleAssetControl = useMockStore((s) => s.toggleAssetControl)
  const removeAssetControl = useMockStore((s) => s.removeAssetControl)
  const attachEvidence = useMockStore((s) => s.attachEvidence)

  const asset = data.assets.find((a) => a.id === assetId) ?? null
  const site = asset ? data.sites.find((s) => s.id === asset.siteId) ?? null : null
  const zone =
    asset && asset.zoneId
      ? data.zones.find((z) => z.id === asset.zoneId) ?? null
      : null

  const linkedScenarios = useMemo(
    () => data.scenarios.filter((s) => s.assetId === assetId),
    [assetId, data.scenarios]
  )

  const evidences = useMemo(
    () => data.evidences.filter((e) => e.entityType === "asset" && e.entityId === assetId),
    [assetId, data.evidences]
  )

  const [newControl, setNewControl] = useState("")

  if (!asset) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Activo no encontrado</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            El activo <span className="font-mono">{assetId}</span> no existe en el
            mock actual.
          </p>
          <Button asChild variant="outline">
            <Link href="/assets">Volver a activos</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  const addControl = () => {
    const t = newControl.trim()
    if (!t) return
    addAssetControl(assetId, t)
    setNewControl("")
    toast.success("Control agregado.")
  }

  const onEvidenceFile = async (file: File) => {
    attachEvidence({
      entityType: "asset",
      entityId: assetId,
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
    })
    toast.success("Evidencia adjuntada (metadata).")
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{asset.name}</h1>
          <p className="text-sm text-muted-foreground">
            {site?.name ?? "Sitio"} {zone ? `· ${zone.name}` : ""}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild>
            <Link
              href={`/scenario-builder?siteId=${encodeURIComponent(
                asset.siteId
              )}&assetId=${encodeURIComponent(assetId)}`}
            >
              <Plus className="size-4" />
              Crear escenario desde activo
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/sites/${asset.siteId}`}>Ver sitio</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Ficha del activo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="text-xs text-muted-foreground">Categoría</div>
                <div className="font-medium">{asset.category}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Dueño</div>
                <div className="font-medium">{asset.owner}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">RTO/RPO (hrs)</div>
                <div className="font-medium">
                  {asset.rtoHours ?? "—"} / {asset.rpoHours ?? "—"}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Dependencias</div>
                <div className="font-medium">
                  {asset.dependencies.join(", ") || "—"}
                </div>
              </div>
            </div>
            <Separator />
            <div>
              <div className="text-xs text-muted-foreground">Descripción</div>
              <div className="text-sm">{asset.description}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Escenarios vinculados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {linkedScenarios.map((s) => (
              <Link
                key={s.id}
                href={`/scenarios/${s.id}`}
                className="block rounded-md border p-3 hover:bg-accent"
              >
                <div className="font-medium">{s.id}</div>
                <div className="text-xs text-muted-foreground">
                  {new Date(s.createdAt).toLocaleDateString()}
                </div>
              </Link>
            ))}
            {linkedScenarios.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay escenarios para este activo.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Controles existentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              {asset.existingControls.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-md border p-3"
                >
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={c.checked}
                      onCheckedChange={() => toggleAssetControl(assetId, c.id)}
                    />
                    <span className="text-sm">{c.label}</span>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeAssetControl(assetId, c.id)}
                    title="Eliminar"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              {asset.existingControls.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay controles registrados.
                </p>
              ) : null}
            </div>

            <div className="flex gap-2">
              <Input
                value={newControl}
                onChange={(e) => setNewControl(e.target.value)}
                placeholder="Nuevo control…"
              />
              <Button variant="outline" onClick={addControl}>
                Agregar
              </Button>
            </div>
          </CardContent>
        </Card>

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
                  void onEvidenceFile(file)
                }}
              />
              <p className="text-xs text-muted-foreground">
                Se guarda solo metadata (nombre/tamaño/tipo).
              </p>
            </div>

            <Separator />
            <div className="space-y-2">
              {evidences.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{e.filename}</div>
                    <div className="text-xs text-muted-foreground">
                      {Math.round(e.size / 1024)} KB · {e.mimeType}
                    </div>
                  </div>
                  <Badge variant="outline">
                    {new Date(e.addedAt).toLocaleDateString()}
                  </Badge>
                </div>
              ))}
              {evidences.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin evidencias.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
