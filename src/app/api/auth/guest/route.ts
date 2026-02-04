import { NextResponse } from "next/server"

import {
  baseCookieOptions,
  COOKIE_NAMES,
  encodeCookieValue,
  type SessionCookieValue,
} from "@/lib/auth/cookies"

export async function POST() {
  const session: SessionCookieValue = {
    id: "usr_guest",
    email: "invitado@mock.local",
    role: "Analista",
    isGuest: true,
  }

  const res = NextResponse.json({ ok: true, session })
  res.cookies.set(COOKIE_NAMES.session, encodeCookieValue(session), {
    ...baseCookieOptions(),
    maxAge: 60 * 60 * 24 * 7,
  })
  return res
}

