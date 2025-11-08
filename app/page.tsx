import { getAllPosts } from "@/lib/posts"
import { Header } from "@/components/header"
import { PostCardSlider } from "@/components/post-card-slider"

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
              <PostCardSlider key={post.id} post={post} />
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
