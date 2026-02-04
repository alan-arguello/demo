import type { Organization, SessionUser } from "@/lib/domain/types"

export const COOKIE_NAMES = {
  session: "mario_session",
  org: "mario_org",
} as const

export type SessionCookieValue = Pick<
  SessionUser,
  "id" | "email" | "role" | "isGuest"
>

export type OrgCookieValue = Pick<Organization, "id" | "name">

export function encodeCookieValue(value: unknown) {
  return encodeURIComponent(JSON.stringify(value))
}

export function decodeCookieValue<T>(value: string | undefined): T | null {
  if (!value) return null
  try {
    return JSON.parse(decodeURIComponent(value)) as T
  } catch {
    return null
  }
}

export function baseCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  }
}

