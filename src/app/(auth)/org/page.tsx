"use client"

import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { useMockStore } from "@/lib/store/mock-store"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

export default function OrgPage() {
  const router = useRouter()
  const [loadingOrgId, setLoadingOrgId] = useState<string | null>(null)

  const session = useMockStore((s) => s.session)
  const data = useMockStore((s) => s.data)
  const setCurrentOrgId = useMockStore((s) => s.setCurrentOrgId)
  const setSession = useMockStore((s) => s.setSession)

  const roleLabel = session?.role ?? "Analista"
  const orgs = useMemo(() => data.orgs, [data.orgs])

  const selectOrg = async (orgId: string) => {
    setLoadingOrgId(orgId)
    try {
      const res = await fetch("/api/auth/select-org", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orgId }),
      })
      const json = (await res.json().catch(() => null)) as
        | { ok: true; org: { id: string; name: string } }
        | { ok: false; error?: string }
        | null

      if (!json?.ok) {
        toast.error(json?.error ?? "No se pudo seleccionar organización.")
        return
      }

      setCurrentOrgId(json.org.id)
      toast.success(`Organización: ${json.org.name}`)
      router.push("/dashboard")
      router.refresh()
    } finally {
      setLoadingOrgId(null)
    }
  }

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    setSession(null)
    setCurrentOrgId(null)
    router.push("/login")
    router.refresh()
  }

  return (
    <div className="w-full space-y-4">
      <Card>
        <CardHeader className="space-y-2">
          <CardTitle className="text-2xl">Selecciona organización</CardTitle>
          <p className="text-sm text-muted-foreground">
            Rol actual: <span className="font-medium">{roleLabel}</span>
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {orgs.map((org) => (
            <div
              key={org.id}
              className="flex items-center justify-between rounded-md border p-3"
            >
              <div>
                <div className="font-medium">{org.name}</div>
                <div className="text-xs text-muted-foreground">{org.id}</div>
              </div>
              <Button
                onClick={() => selectOrg(org.id)}
                disabled={loadingOrgId !== null}
              >
                {loadingOrgId === org.id ? "Entrando..." : "Entrar"}
              </Button>
            </div>
          ))}

          <Separator />
          <Button variant="outline" className="w-full" onClick={logout}>
            Cerrar sesión
          </Button>
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Nota: esta pantalla existe para el caso multi-tenant (mock).
      </p>
    </div>
  )
}
