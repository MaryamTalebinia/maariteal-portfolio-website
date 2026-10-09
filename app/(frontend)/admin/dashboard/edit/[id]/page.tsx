import { AdminHeader } from "@/components/admin-header"
import { PostForm } from "@/components/post-form"
import { getSession } from "@/lib/session"
import { getPostById } from "@/lib/posts"
import { redirect, notFound } from "next/navigation"

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    redirect("/admin")
  }

  const { id } = await params
  const postId = Number.parseInt(id)
  if (isNaN(postId)) {
    notFound()
  }

  const post = await getPostById(postId)
  if (!post) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader />
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Edit Post</h1>
          <p className="text-muted-foreground">Update your post information</p>
        </div>
        <PostForm post={post} />
      </main>
    </div>
  )
}
