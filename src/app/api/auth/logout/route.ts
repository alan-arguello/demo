import { NextResponse } from "next/server"

import { baseCookieOptions, COOKIE_NAMES } from "@/lib/auth/cookies"

export async function POST() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE_NAMES.session, "", { ...baseCookieOptions(), maxAge: 0 })
  res.cookies.set(COOKIE_NAMES.org, "", { ...baseCookieOptions(), maxAge: 0 })
  return res
}

