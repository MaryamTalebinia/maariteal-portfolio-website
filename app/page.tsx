import { getAllPosts } from "@/lib/posts"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { PostCardSlider } from "@/components/post-card-slider"
import { generatePersonSchema, generateWebsiteSchema } from "@/lib/structured-data"

export default async function HomePage() {
  const posts = await getAllPosts()

  const personSchema = generatePersonSchema()
  const websiteSchema = generateWebsiteSchema()

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />

      <div className="min-h-screen bg-background">
        <Header />

        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="sr-only">Portfolio Projects</h2>
          {posts.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-muted-foreground">No posts available yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
              {posts.map((post) => (
                <article key={post.id}>
                  <PostCardSlider post={post} />
                </article>
              ))}
            </div>
          )}
        </main>

        <Footer />
      </div>
    </>
  )
}
