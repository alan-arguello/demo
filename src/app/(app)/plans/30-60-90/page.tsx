"use client"

import Link from "next/link"
import { useMemo } from "react"
import { CalendarClock } from "lucide-react"

import type { MitigationStatus } from "@/lib/domain/types"
import { useMockStore } from "@/lib/store/mock-store"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type Column = { label: string; horizon: 30 | 60 | 90 }

const columns: Column[] = [
  { label: "30 días", horizon: 30 },
  { label: "60 días", horizon: 60 },
  { label: "90 días", horizon: 90 },
]

const NOW_MS = Date.now()

export default function Plan306090Page() {
  const data = useMockStore((s) => s.data)
  const currentOrgId = useMockStore((s) => s.currentOrgId)
  const updateMitigationStatus = useMockStore((s) => s.updateMitigationStatus)

  const orgSites = useMemo(
    () => data.sites.filter((s) => s.orgId === currentOrgId),
    [currentOrgId, data.sites]
  )
  const siteIds = useMemo(() => new Set(orgSites.map((s) => s.id)), [orgSites])
  const orgScenarioIds = useMemo(() => {
    const set = new Set<string>()
    for (const s of data.scenarios) if (siteIds.has(s.siteId)) set.add(s.id)
    return set
  }, [data.scenarios, siteIds])

  const assetById = useMemo(
    () => new Map(data.assets.map((a) => [a.id, a])),
    [data.assets]
  )
  const scenarioById = useMemo(
    () => new Map(data.scenarios.map((s) => [s.id, s])),
    [data.scenarios]
  )
  const siteById = useMemo(
    () => new Map(data.sites.map((s) => [s.id, s])),
    [data.sites]
  )

  const actions = useMemo(
    () =>
      data.actions
        .filter((a) => orgScenarioIds.has(a.scenarioId))
        .sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1)),
    [data.actions, orgScenarioIds]
  )

  const actionsByHorizon = useMemo(() => {
    const map = new Map<30 | 60 | 90, typeof actions>()
    map.set(30, [])
    map.set(60, [])
    map.set(90, [])
    for (const a of actions) map.get(a.horizon)?.push(a)
    return map
  }, [actions])

  const statusLabel: Record<MitigationStatus, string> = {
    todo: "To do",
    doing: "Doing",
    done: "Done",
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Plan 30/60/90</h1>
          <p className="text-sm text-muted-foreground">
            Acciones por horizonte (mock).
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/scenarios">
            <CalendarClock className="size-4" />
            Ver escenarios
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {columns.map((col) => (
          <Card key={col.horizon}>
            <CardHeader>
              <CardTitle className="text-base">{col.label}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(actionsByHorizon.get(col.horizon) ?? []).map((a) => {
                const scn = scenarioById.get(a.scenarioId)
                const asset = scn ? assetById.get(scn.assetId) : null
                const site = scn ? siteById.get(scn.siteId) : null
                const overdue =
                  a.status !== "done" && new Date(a.dueDate).getTime() < NOW_MS

                return (
                  <div key={a.id} className="rounded-md border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{a.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {site?.name ?? "Sitio"} · {asset?.name ?? "Activo"}
                        </div>
                      </div>
                      <Badge variant="outline" className={overdue ? "border-red-500/40 text-red-600" : ""}>
                        {new Date(a.dueDate).toLocaleDateString()}
                      </Badge>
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
                          <SelectItem value="todo">{statusLabel.todo}</SelectItem>
                          <SelectItem value="doing">{statusLabel.doing}</SelectItem>
                          <SelectItem value="done">{statusLabel.done}</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button asChild size="sm" variant="outline">
                        <Link href={`/scenarios/${a.scenarioId}`}>Abrir</Link>
                      </Button>
                    </div>
                  </div>
                )
              })}

              {(actionsByHorizon.get(col.horizon) ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay acciones para este horizonte.
                </p>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
