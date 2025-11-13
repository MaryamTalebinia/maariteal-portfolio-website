import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { jwtVerify } from "jose"

const SECRET_KEY = (() => {
  const secret = process.env.JWT_SECRET
  if (!secret || secret === "your-secret-key-change-in-production") {
    throw new Error("CRITICAL: JWT_SECRET must be set in environment variables")
  }
  return new TextEncoder().encode(secret)
})()

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("session")?.value
  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin")
  const isLoginPage = request.nextUrl.pathname === "/admin"

  let isAuthenticated = false
  if (token) {
    try {
      await jwtVerify(token, SECRET_KEY)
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
  matcher: "/admin/:path*",
}
