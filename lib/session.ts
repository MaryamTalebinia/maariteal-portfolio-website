import { cookies } from "next/headers"
import { SignJWT, jwtVerify } from "jose"

const SECRET_KEY = (() => {
  const secret = process.env.JWT_SECRET
  if (!secret || secret === "your-secret-key-change-in-production") {
    throw new Error(
      "CRITICAL SECURITY ERROR: JWT_SECRET environment variable must be set to a secure random value. " +
        "Generate one using: openssl rand -base64 32",
    )
  }
  return new TextEncoder().encode(secret)
})()

export interface SessionData {
  adminId: number
  username: string
}

export async function createSession(data: SessionData) {
  const token = await new SignJWT(data).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(SECRET_KEY)

  const cookieStore = await cookies()
  cookieStore.set("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  })
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get("session")?.value

  if (!token) return null

  try {
    const { payload } = await jwtVerify(token, SECRET_KEY)
    return payload as SessionData
  } catch {
    return null
  }
}

export async function deleteSession() {
  const cookieStore = await cookies()
  cookieStore.delete("session")
}
