import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { COOKIE_NAMES } from "@/lib/auth/cookies"

export default async function Home() {
  const jar = await cookies()
  const hasSession = Boolean(jar.get(COOKIE_NAMES.session)?.value)
  const hasOrg = Boolean(jar.get(COOKIE_NAMES.org)?.value)

  if (!hasSession) redirect("/login")
  if (!hasOrg) redirect("/org")
  redirect("/dashboard")
}

