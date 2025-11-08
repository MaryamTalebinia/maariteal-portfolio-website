import { redirect } from "next/navigation"
import { getSession } from "@/lib/session"
import { AdminHeader } from "@/components/admin-header"
import { SettingsForms } from "@/components/settings-forms"

export default async function AdminSettingsPage() {
  const session = await getSession()

  if (!session) {
    redirect("/admin")
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <AdminHeader />

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Account Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your admin account credentials</p>
        </div>

        <SettingsForms currentUsername={session.username} />
      </main>
    </div>
  )
}
