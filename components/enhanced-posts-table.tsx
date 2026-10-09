"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { projectURL } from "@/lib/project-url"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  deletePostAction,
  reorderPostsAction,
  duplicatePostAction,
  updatePostOrderAction,
} from "@/app/(frontend)/admin/dashboard/actions"
import { Search, GripVertical, ChevronLeft, ChevronRight, Copy, Eye } from "lucide-react"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ADMIN_POSTS_PER_PAGE } from "@/lib/constants"

interface Post {
  id: number
  slug?: string | null
  title: string
  excerpt: string | null
  content: string
  cover_image: string | null
  published: boolean
  display_order: number
  created_at: Date
  images: { id: number; image_url: string }[]
}

function SortablePostRow({
  post,
  onDelete,
  onDuplicate,
  onOrderChange,
  deletingId,
  duplicatingId,
}: {
  post: Post
  onDelete: (id: number) => void
  onDuplicate: (id: number) => void
  onOrderChange: (id: number, newOrder: number) => void
  deletingId: number | null
  duplicatingId: number | null
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: post.id })
  const [orderValue, setOrderValue] = useState(post.display_order.toString())
  const [isEditingOrder, setIsEditingOrder] = useState(false)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const thumbnail = post.cover_image || (post.images.length > 0 ? post.images[0].image_url : null)

  const handleOrderSubmit = () => {
    const newOrder = Number.parseInt(orderValue, 10)
    if (!isNaN(newOrder) && newOrder !== post.display_order) {
      onOrderChange(post.id, newOrder)
    } else {
      setOrderValue(post.display_order.toString())
    }
    setIsEditingOrder(false)
  }

  return (
    <tr ref={setNodeRef} style={style} className="border-b last:border-0 hover:bg-muted/30">
      <td className="p-4">
        <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
          <GripVertical className="h-5 w-5 text-muted-foreground" />
        </div>
      </td>
      <td className="p-4">
        {isEditingOrder ? (
          <Input
            type="number"
            value={orderValue}
            onChange={(e) => setOrderValue(e.target.value)}
            onBlur={handleOrderSubmit}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleOrderSubmit()
              if (e.key === "Escape") {
                setOrderValue(post.display_order.toString())
                setIsEditingOrder(false)
              }
            }}
            className="w-16 h-8 text-center"
            autoFocus
          />
        ) : (
          <button
            onClick={() => setIsEditingOrder(true)}
            className="w-12 h-8 rounded border bg-muted/50 hover:bg-muted text-sm font-medium flex items-center justify-center"
            title="Click to edit order"
          >
            {post.display_order}
          </button>
        )}
      </td>
      <td className="p-4">
        {thumbnail ? (
          <div className="relative w-16 h-16 rounded overflow-hidden bg-muted">
            <Image src={thumbnail || "/placeholder.svg"} alt={post.title} fill className="object-cover" />
          </div>
        ) : (
          <div className="w-16 h-16 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">
            No image
          </div>
        )}
      </td>
      <td className="p-4">
        <div>
          <Link href={projectURL(post)} target="_blank" className="font-medium hover:underline">
            {post.title}
          </Link>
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
          <Link href={projectURL(post)} target="_blank">
            <Button variant="ghost" size="sm" title="View post">
              <Eye className="h-4 w-4" />
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDuplicate(post.id)}
            disabled={duplicatingId === post.id}
            title="Duplicate post"
          >
            {duplicatingId === post.id ? "..." : <Copy className="h-4 w-4" />}
          </Button>
          <Link href={`/admin/dashboard/edit/${post.id}`}>
            <Button variant="outline" size="sm">
              Edit
            </Button>
          </Link>
          <Button variant="destructive" size="sm" onClick={() => onDelete(post.id)} disabled={deletingId === post.id}>
            {deletingId === post.id ? "..." : "Delete"}
          </Button>
        </div>
      </td>
    </tr>
  )
}

export function EnhancedPostsTable({ posts: initialPosts }: { posts: Post[] }) {
  const [posts, setPosts] = useState(initialPosts)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [duplicatingId, setDuplicatingId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [isReordering, setIsReordering] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) return posts

    const query = searchQuery.toLowerCase()
    return posts.filter(
      (post) =>
        post.title.toLowerCase().includes(query) ||
        post.excerpt?.toLowerCase().includes(query) ||
        post.content.toLowerCase().includes(query),
    )
  }, [posts, searchQuery])

  const totalPages = Math.ceil(filteredPosts.length / ADMIN_POSTS_PER_PAGE)
  const paginatedPosts = useMemo(() => {
    const startIndex = (currentPage - 1) * ADMIN_POSTS_PER_PAGE
    return filteredPosts.slice(startIndex, startIndex + ADMIN_POSTS_PER_PAGE)
  }, [filteredPosts, currentPage])

  async function handleDelete(id: number) {
    if (!confirm("Are you sure you want to delete this post?")) return

    setDeletingId(id)
    await deletePostAction(id)
    setPosts((prev) => prev.filter((p) => p.id !== id))
    setDeletingId(null)
  }

  async function handleDuplicate(id: number) {
    setDuplicatingId(id)
    const result = await duplicatePostAction(id)
    const newPost = result.newPost
    if (result.success && newPost) {
      setPosts((prev) => [...prev, newPost])
    }
    setDuplicatingId(null)
  }

  async function handleOrderChange(id: number, newOrder: number) {
    setIsReordering(true)

    // Update local state immediately
    setPosts((prev) => {
      const updated = prev.map((p) => (p.id === id ? { ...p, display_order: newOrder } : p))
      // Re-sort by display_order
      return updated.sort((a, b) => a.display_order - b.display_order)
    })

    // Save to server
    const result = await updatePostOrderAction(id, newOrder)
    if (!result.success) {
      // Revert on error
      setPosts(initialPosts)
    }

    setIsReordering(false)
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event

    if (!over || active.id === over.id) return

    const oldIndex = filteredPosts.findIndex((p) => p.id === active.id)
    const newIndex = filteredPosts.findIndex((p) => p.id === over.id)

    if (oldIndex === -1 || newIndex === -1) return

    const reorderedFiltered = arrayMove(filteredPosts, oldIndex, newIndex)

    let newPosts: typeof posts
    if (searchQuery.trim()) {
      const orderMap = new Map(reorderedFiltered.map((post, index) => [post.id, index]))
      newPosts = [...posts].sort((a, b) => {
        const aOrder = orderMap.get(a.id)
        const bOrder = orderMap.get(b.id)
        if (aOrder !== undefined && bOrder !== undefined) return aOrder - bOrder
        if (aOrder !== undefined) return -1
        if (bOrder !== undefined) return 1
        return 0
      })
    } else {
      newPosts = reorderedFiltered
    }

    const updatedPosts = newPosts.map((p, index) => ({ ...p, display_order: index + 1 }))
    setPosts(updatedPosts)

    setIsReordering(true)
    const postIds = updatedPosts.map((p) => p.id)
    await reorderPostsAction(postIds)
    setIsReordering(false)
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
      <div className="p-4 border-b bg-muted/30">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search posts by title, excerpt, or content..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              className="pl-9"
            />
          </div>
          {isReordering && <span className="text-sm text-muted-foreground">Saving order...</span>}
        </div>
      </div>

      <div className="overflow-x-auto">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <table className="w-full">
            <thead className="bg-muted/50 border-b">
              <tr>
                <th className="text-left p-4 font-medium w-12"></th>
                <th className="text-left p-4 font-medium w-16">Order</th>
                <th className="text-left p-4 font-medium w-20">Preview</th>
                <th className="text-left p-4 font-medium">Title</th>
                <th className="text-left p-4 font-medium w-28">Status</th>
                <th className="text-left p-4 font-medium w-32">Created</th>
                <th className="text-right p-4 font-medium w-48">Actions</th>
              </tr>
            </thead>
            <tbody>
              <SortableContext items={filteredPosts.map((p) => p.id)} strategy={verticalListSortingStrategy}>
                {paginatedPosts.map((post) => (
                  <SortablePostRow
                    key={post.id}
                    post={post}
                    onDelete={handleDelete}
                    onDuplicate={handleDuplicate}
                    onOrderChange={handleOrderChange}
                    deletingId={deletingId}
                    duplicatingId={duplicatingId}
                  />
                ))}
              </SortableContext>
            </tbody>
          </table>
        </DndContext>
      </div>

      <div className="p-4 border-t bg-muted/30 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {filteredPosts.length > 0 ? (
            <>
              Showing {(currentPage - 1) * ADMIN_POSTS_PER_PAGE + 1} to{" "}
              {Math.min(currentPage * ADMIN_POSTS_PER_PAGE, filteredPosts.length)} of {filteredPosts.length} posts
            </>
          ) : (
            "No posts found"
          )}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <div className="text-sm font-medium">
              Page {currentPage} of {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
