import { AdminHeader } from "@/components/admin-header"
import { PostForm } from "@/components/post-form"
import { getSession } from "@/lib/session"
import { redirect } from "next/navigation"

export default async function NewPostPage() {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader />
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Create New Post</h1>
          <p className="text-muted-foreground">Add a new post to your portfolio</p>
        </div>
        <PostForm />
      </main>
    </div>
  )
}
