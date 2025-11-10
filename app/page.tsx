import { getAllPosts } from "@/lib/posts"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { PostCardSlider } from "@/components/post-card-slider"

export default async function HomePage() {
  const posts = await getAllPosts()

  console.log("[v0] Posts loaded:", posts.length, "posts")
  console.log(
    "[v0] Post order:",
    posts.map((p) => ({ id: p.id, title: p.title, display_order: p.display_order })),
  )

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {posts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">No posts available yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 lg:gap-10">
            {posts.map((post) => (
              <PostCardSlider key={post.id} post={post} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
