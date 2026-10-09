"use server"

import { verifyAdmin } from "@/lib/auth"
import { createSession, deleteSession } from "@/lib/session"
import { redirect } from "next/navigation"
import { checkRateLimit } from "@/lib/validation"

export async function loginAction(prevState: any, formData: FormData) {
  const username = formData.get("username") as string
  const password = formData.get("password") as string

  if (!username || !password) {
    return { error: "Username and password are required" }
  }

  const rateLimitKey = `login:${username}`
  const rateLimit = checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000)

  if (!rateLimit.allowed) {
    const minutesRemaining = Math.ceil((rateLimit.resetTime - Date.now()) / 60000)
    return {
      error: `Too many login attempts. Please try again in ${minutesRemaining} minutes.`,
    }
  }

  const admin = await verifyAdmin(username, password)

  if (!admin) {
    console.warn(`[v0] Failed login attempt for username: ${username}`)
    return { error: "Invalid username or password" }
  }

  checkRateLimit(rateLimitKey, 5, 0)

  await createSession({ adminId: admin.id, username: admin.username })
  redirect("/admin/dashboard")
}

export async function logoutAction() {
  await deleteSession()
  redirect("/admin")
}
