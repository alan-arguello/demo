"use client"

import { useEffect } from "react"

import type { SessionUser } from "@/lib/domain/types"
import { useMockStore } from "@/lib/store/mock-store"

type AuthStateResponse = {
  ok: boolean
  session: SessionUser | null
  org: { id: string; name: string } | null
}

export function SessionSync() {
  const setSession = useMockStore((s) => s.setSession)
  const setCurrentOrgId = useMockStore((s) => s.setCurrentOrgId)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      const res = await fetch("/api/auth/state", { cache: "no-store" })
      const json = (await res.json().catch(() => null)) as AuthStateResponse | null
      if (cancelled || !json?.ok) return

      setSession(json.session)
      setCurrentOrgId(json.org?.id ?? null)
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [setCurrentOrgId, setSession])

  return null
}
