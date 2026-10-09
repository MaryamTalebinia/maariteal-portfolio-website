import { redirect } from "next/navigation"
import { getSession } from "@/lib/session"
import { AdminHeader } from "@/components/admin-header"
import { SettingsForms } from "@/components/settings-forms"
import { ApiKeyManager } from "@/components/api-key-manager"
import { getApiKey } from "@/lib/seo"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default async function AdminSettingsPage() {
  const session = await getSession()

  if (!session) {
    redirect("/admin")
  }

  // Check if API keys exist
  const hasOpenAIKey = !!(await getApiKey("openai"))
  const hasGeminiKey = !!(await getApiKey("gemini"))

  return (
    <div className="min-h-screen bg-muted/30">
      <AdminHeader />

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your admin account and integrations</p>
        </div>

        <Tabs defaultValue="account" className="space-y-6">
          <TabsList>
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="seo">SEO & AI</TabsTrigger>
          </TabsList>

          <TabsContent value="account">
            <SettingsForms currentUsername={session.username} />
          </TabsContent>

          <TabsContent value="seo">
            <ApiKeyManager hasOpenAIKey={hasOpenAIKey} hasGeminiKey={hasGeminiKey} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
