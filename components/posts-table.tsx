"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { deletePostAction } from "@/app/(frontend)/admin/dashboard/actions"
import { useState } from "react"

interface Post {
  id: number
  title: string
  excerpt: string
  published: boolean
  created_at: Date
}

export function PostsTable({ posts }: { posts: Post[] }) {
  const [deletingId, setDeletingId] = useState<number | null>(null)

  async function handleDelete(id: number) {
    if (!confirm("Are you sure you want to delete this post?")) return

    setDeletingId(id)
    await deletePostAction(id)
    setDeletingId(null)
  }

  if (posts.length === 0) {
    return (
      <div className="bg-card rounded-lg border p-12 text-center">
        <p className="text-muted-foreground">No posts yet. Create your first post to get started!</p>
      </div>
    )
  }

  return (
    <div className="bg-card rounded-lg border overflow-hidden">
      <table className="w-full">
        <thead className="bg-muted/50 border-b">
          <tr>
            <th className="text-left p-4 font-medium">Title</th>
            <th className="text-left p-4 font-medium">Status</th>
            <th className="text-left p-4 font-medium">Created</th>
            <th className="text-right p-4 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr key={post.id} className="border-b last:border-0 hover:bg-muted/30">
              <td className="p-4">
                <div>
                  <div className="font-medium">{post.title}</div>
                  <div className="text-sm text-muted-foreground line-clamp-1">{post.excerpt}</div>
                </div>
              </td>
              <td className="p-4">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    post.published ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {post.published ? "Published" : "Draft"}
                </span>
              </td>
              <td className="p-4 text-sm text-muted-foreground">{new Date(post.created_at).toLocaleDateString()}</td>
              <td className="p-4">
                <div className="flex items-center justify-end gap-2">
                  <Link href={`/admin/dashboard/edit/${post.id}`}>
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(post.id)}
                    disabled={deletingId === post.id}
                  >
                    {deletingId === post.id ? "Deleting..." : "Delete"}
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
