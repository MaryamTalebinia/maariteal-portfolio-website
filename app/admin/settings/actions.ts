"use server"

import { getSession, deleteSession, createSession } from "@/lib/session"
import { verifyAdmin, updateAdminCredentials } from "@/lib/auth"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { saveApiKey, deleteApiKey } from "@/lib/seo"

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

export async function saveOpenAIKeyAction(prevState: any, formData: FormData) {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  const apiKey = formData.get("apiKey") as string

  if (!apiKey || apiKey.trim().length === 0) {
    return { message: "API key is required", success: false }
  }

  try {
    await saveApiKey("openai", apiKey)
    revalidatePath("/admin/settings")
    return { message: "OpenAI API key saved successfully!", success: true }
  } catch (error) {
    console.error("[v0] Save OpenAI key error:", error)
    return { message: "Failed to save API key", success: false }
  }
}

export async function saveGeminiKeyAction(prevState: any, formData: FormData) {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  const apiKey = formData.get("apiKey") as string

  if (!apiKey || apiKey.trim().length === 0) {
    return { message: "API key is required", success: false }
  }

  try {
    console.log("[v0] Testing Gemini API key validity with gemini-2.0-flash-exp...")
    const testResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp?key=${apiKey}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      },
    )

    if (!testResponse.ok) {
      const errorText = await testResponse.text()
      console.error("[v0] Gemini API key validation failed:", errorText)
      console.error("[v0] Status:", testResponse.status, testResponse.statusText)

      if (testResponse.status === 404) {
        return {
          message:
            "Invalid API key or model not accessible. Please verify:\n1. Your API key is correct (from Google AI Studio)\n2. The Gemini API is enabled in your Google Cloud project\n3. Your API key has access to gemini-2.0-flash-exp model",
          success: false,
        }
      } else if (testResponse.status === 400) {
        return {
          message: "Invalid API key format. Please check your API key from Google AI Studio.",
          success: false,
        }
      }

      return {
        message: `API key validation failed: ${testResponse.status} ${testResponse.statusText}`,
        success: false,
      }
    }

    await saveApiKey("gemini", apiKey)
    revalidatePath("/admin/settings")
    console.log("[v0] Gemini API key saved and validated successfully")
    return { message: "Gemini API key saved and validated successfully!", success: true }
  } catch (error: any) {
    console.error("[v0] Save Gemini key error:", error)
    return { message: `Failed to save API key: ${error.message}`, success: false }
  }
}

export async function deleteOpenAIKeyAction() {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  try {
    await deleteApiKey("openai")
    revalidatePath("/admin/settings")
    return { message: "OpenAI API key deleted", success: true }
  } catch (error) {
    console.error("[v0] Delete OpenAI key error:", error)
    return { message: "Failed to delete API key", success: false }
  }
}

export async function deleteGeminiKeyAction() {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  try {
    await deleteApiKey("gemini")
    revalidatePath("/admin/settings")
    return { message: "Gemini API key deleted", success: true }
  } catch (error) {
    console.error("[v0] Delete Gemini key error:", error)
    return { message: "Failed to delete API key", success: false }
  }
}
