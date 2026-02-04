import { NextResponse } from "next/server"
import { cookies } from "next/headers"

import {
  COOKIE_NAMES,
  decodeCookieValue,
  type OrgCookieValue,
  type SessionCookieValue,
} from "@/lib/auth/cookies"

export const dynamic = "force-dynamic"

export async function GET() {
  const jar = await cookies()

  const session = decodeCookieValue<SessionCookieValue>(
    jar.get(COOKIE_NAMES.session)?.value
  )
  const org = decodeCookieValue<OrgCookieValue>(jar.get(COOKIE_NAMES.org)?.value)

  const res = NextResponse.json({ ok: true, session, org })
  res.headers.set("Cache-Control", "no-store")
  return res
}

