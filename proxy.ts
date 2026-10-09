import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { jwtVerify } from "jose"

const getSecretKey = () => {
  const secret = process.env.JWT_SECRET
  if (!secret || secret === "your-secret-key-change-in-production") {
    throw new Error("CRITICAL: JWT_SECRET must be set in environment variables")
  }
  return new TextEncoder().encode(secret)
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  if (pathname.startsWith('/api/')) {
    if (process.env.CMS_ENABLED === '1' && pathname !== '/api/cms' && !pathname.startsWith('/api/cms/')) {
      return NextResponse.json({ error: 'Content is now managed in Payload.' }, { status: 410 })
    }
    return NextResponse.next()
  }
  if (process.env.CMS_ENABLED === "1") {
    return NextResponse.redirect(new URL("/cms", request.url))
  }
  const token = request.cookies.get("session")?.value
  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin")
  const isLoginPage = request.nextUrl.pathname === "/admin"

  let isAuthenticated = false
  if (token) {
    try {
      await jwtVerify(token, getSecretKey())
      isAuthenticated = true
    } catch {
      isAuthenticated = false
    }
  }

  if (isAdminRoute && !isLoginPage && !isAuthenticated) {
    return NextResponse.redirect(new URL("/admin", request.url))
  }

  if (isLoginPage && isAuthenticated) {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
}
