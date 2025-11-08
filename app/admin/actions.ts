"use server"

import { verifyAdmin } from "@/lib/auth"
import { createSession, deleteSession } from "@/lib/session"
import { redirect } from "next/navigation"

export async function loginAction(prevState: any, formData: FormData) {
  const username = formData.get("username") as string
  const password = formData.get("password") as string

  if (!username || !password) {
    return { error: "Username and password are required" }
  }

  const admin = await verifyAdmin(username, password)

  if (!admin) {
    return { error: "Invalid username or password" }
  }

  await createSession({ adminId: admin.id, username: admin.username })
  redirect("/admin/dashboard")
}

export async function logoutAction() {
  await deleteSession()
  redirect("/admin")
}
