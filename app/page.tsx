import Link from "next/link"
import { getAllPosts } from "@/lib/posts"
import { Header } from "@/components/header"

export default async function HomePage() {
  const posts = await getAllPosts()

  console.log("[v0] Posts loaded:", posts.length, "posts")
  console.log("[v0] First post:", posts[0])

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-12">
        {posts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">No posts available yet.</p>
          </div>
        ) : (
          <div className="columns-1 md:columns-2 lg:columns-3 gap-4 space-y-4">
            {posts.map((post) => (
              <Link key={post.id} href={`/posts/${post.id}`} className="block break-inside-avoid mb-4 group">
                <div className="relative overflow-hidden rounded-lg shadow-md hover:shadow-xl transition-shadow">
                  {post.cover_image && (
                    <img
                      src={post.cover_image || "/placeholder.svg"}
                      alt={post.title}
                      className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                      <h3 className="font-bold text-lg mb-1">{post.title}</h3>
                      {post.excerpt && <p className="text-sm text-white/90">{post.excerpt}</p>}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-border/40 mt-20">
        <div className="container mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          <p>© 2025 Portfolio. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
