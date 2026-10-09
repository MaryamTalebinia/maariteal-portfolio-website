import { redirect } from "next/navigation"
import { getSession } from "@/lib/session"
import { getAllPostsForAdmin } from "@/lib/posts"
import { AdminHeader } from "@/components/admin-header"
import { EnhancedPostsTable } from "@/components/enhanced-posts-table"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function DashboardPage() {
  const session = await getSession()

  if (!session) {
    redirect("/admin")
  }

  const posts = await getAllPostsForAdmin()
  const publishedCount = posts.filter((p) => p.published).length
  const draftCount = posts.filter((p) => !p.published).length

  return (
    <div className="min-h-screen bg-muted/30">
      <AdminHeader />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Manage your portfolio posts</p>
          </div>
          <Link href="/admin/dashboard/new">
            <Button>Create New Post</Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-card p-6 rounded-lg border shadow-sm">
            <div className="text-sm font-medium text-muted-foreground">Total Posts</div>
            <div className="text-3xl font-bold mt-2">{posts.length}</div>
          </div>
          <div className="bg-card p-6 rounded-lg border shadow-sm">
            <div className="text-sm font-medium text-muted-foreground">Published</div>
            <div className="text-3xl font-bold mt-2 text-green-600">{publishedCount}</div>
          </div>
          <div className="bg-card p-6 rounded-lg border shadow-sm">
            <div className="text-sm font-medium text-muted-foreground">Drafts</div>
            <div className="text-3xl font-bold mt-2 text-amber-600">{draftCount}</div>
          </div>
        </div>

        <EnhancedPostsTable posts={posts} />
      </main>
    </div>
  )
}
