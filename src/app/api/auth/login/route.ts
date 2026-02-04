import { NextResponse } from "next/server"

import {
  baseCookieOptions,
  COOKIE_NAMES,
  encodeCookieValue,
  type SessionCookieValue,
} from "@/lib/auth/cookies"

type Body = { email?: string; password?: string }

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body
  const email = String(body.email ?? "").trim().toLowerCase()
  const password = String(body.password ?? "")

  if (!email || !password) {
    return NextResponse.json(
      { ok: false, error: "Ingresa email y contraseña." },
      { status: 400 }
    )
  }

  if (email.includes("blocked")) {
    return NextResponse.json(
      { ok: false, error: "Cuenta bloqueada." },
      { status: 403 }
    )
  }

  const isValid = email === "demo@demo.com" && password === "demo"
  if (!isValid) {
    return NextResponse.json(
      { ok: false, error: "Credenciales inválidas." },
      { status: 401 }
    )
  }

  const session: SessionCookieValue = {
    id: "usr_demo",
    email,
    role: "Analista",
    isGuest: false,
  }

  const res = NextResponse.json({ ok: true, session })
  res.cookies.set(COOKIE_NAMES.session, encodeCookieValue(session), {
    ...baseCookieOptions(),
    maxAge: 60 * 60 * 24 * 7,
  })
  return res
}

