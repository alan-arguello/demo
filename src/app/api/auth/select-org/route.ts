import { NextResponse } from "next/server"

import {
  baseCookieOptions,
  COOKIE_NAMES,
  encodeCookieValue,
  type OrgCookieValue,
} from "@/lib/auth/cookies"
import { makeSeedData } from "@/lib/mock/seed"

type Body = { orgId?: string }

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body
  const orgId = String(body.orgId ?? "")

  const org = makeSeedData().orgs.find((o) => o.id === orgId)
  if (!org) {
    return NextResponse.json(
      { ok: false, error: "Organización inválida." },
      { status: 400 }
    )
  }

  const cookieValue: OrgCookieValue = { id: org.id, name: org.name }
  const res = NextResponse.json({ ok: true, org: cookieValue })
  res.cookies.set(COOKIE_NAMES.org, encodeCookieValue(cookieValue), {
    ...baseCookieOptions(),
    maxAge: 60 * 60 * 24 * 30,
  })
  return res
}

