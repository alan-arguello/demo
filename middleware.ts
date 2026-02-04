import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

const AUTH_PATH = "/login"
const ORG_PATH = "/org"

function isFileRequest(pathname: string) {
  // Any request with an extension (e.g. /logo.png, /robots.txt)
  return /\.[a-zA-Z0-9]+$/.test(pathname)
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    isFileRequest(pathname)
  ) {
    return NextResponse.next()
  }

  const session = req.cookies.get("mario_session")?.value
  const org = req.cookies.get("mario_org")?.value

  const isAuthRoute = pathname === AUTH_PATH
  const isOrgRoute = pathname === ORG_PATH

  if (!session) {
    return isAuthRoute
      ? NextResponse.next()
      : NextResponse.redirect(new URL(AUTH_PATH, req.url))
  }

  // Authenticated
  if (isAuthRoute) {
    return NextResponse.redirect(new URL(org ? "/dashboard" : ORG_PATH, req.url))
  }

  if (!org && !isOrgRoute) {
    return NextResponse.redirect(new URL(ORG_PATH, req.url))
  }

  if (org && isOrgRoute) {
    return NextResponse.redirect(new URL("/dashboard", req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
}

