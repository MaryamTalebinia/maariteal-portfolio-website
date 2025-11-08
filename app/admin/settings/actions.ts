"use server"

import { getSession, deleteSession, createSession } from "@/lib/session"
import { verifyAdmin, updateAdminCredentials } from "@/lib/auth"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"

export async function updateUsernameAction(prevState: any, formData: FormData) {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  const newUsername = formData.get("newUsername") as string
  const currentPassword = formData.get("currentPassword") as string

  // Validate inputs
  if (!newUsername || !currentPassword) {
    return { message: "All fields are required", success: false }
  }

  if (newUsername.length < 3) {
    return { message: "Username must be at least 3 characters long", success: false }
  }

  try {
    // Verify current password
    const admin = await verifyAdmin(session.username, currentPassword)
    if (!admin) {
      return { message: "Current password is incorrect", success: false }
    }

    // Update username only (no password change)
    await updateAdminCredentials(admin.id, newUsername)

    // Update session with new username
    await createSession({ adminId: admin.id, username: newUsername })

    revalidatePath("/admin/settings")
    return { message: "Username updated successfully!", success: true }
  } catch (error) {
    console.error("[v0] Update username error:", error)
    return { message: "Failed to update username. Please try again.", success: false }
  }
}

export async function updatePasswordAction(prevState: any, formData: FormData) {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  const currentPassword = formData.get("currentPassword") as string
  const newPassword = formData.get("newPassword") as string
  const confirmPassword = formData.get("confirmPassword") as string

  // Validate inputs
  if (!currentPassword || !newPassword || !confirmPassword) {
    return { message: "All fields are required", success: false }
  }

  if (newPassword.length < 8) {
    return { message: "New password must be at least 8 characters long", success: false }
  }

  if (newPassword !== confirmPassword) {
    return { message: "New passwords do not match", success: false }
  }

  if (currentPassword === newPassword) {
    return { message: "New password must be different from current password", success: false }
  }

  try {
    // Verify current password
    const admin = await verifyAdmin(session.username, currentPassword)
    if (!admin) {
      return { message: "Current password is incorrect", success: false }
    }

    // Update password (keep same username)
    await updateAdminCredentials(admin.id, session.username, newPassword)

    revalidatePath("/admin/settings")
    return { message: "Password updated successfully!", success: true }
  } catch (error) {
    console.error("[v0] Update password error:", error)
    return { message: "Failed to update password. Please try again.", success: false }
  }
}

export async function resetPasswordAction(prevState: any, formData: FormData) {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  const newPassword = formData.get("newPassword") as string
  const confirmPassword = formData.get("confirmPassword") as string

  // Validate inputs
  if (!newPassword || !confirmPassword) {
    return { message: "All fields are required", success: false }
  }

  if (newPassword.length < 8) {
    return { message: "New password must be at least 8 characters long", success: false }
  }

  if (newPassword !== confirmPassword) {
    return { message: "Passwords do not match", success: false }
  }

  try {
    // Emergency reset - no current password verification
    await updateAdminCredentials(session.adminId, session.username, newPassword)

    // Log out user for security
    await deleteSession()

    revalidatePath("/admin")
  } catch (error) {
    console.error("[v0] Reset password error:", error)
    return { message: "Failed to reset password. Please try again.", success: false }
  }

  // Redirect after successful reset
  redirect("/admin")
}
