import { getAllPosts } from "@/lib/posts"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { PostCardSlider } from "@/components/post-card-slider"
import { generatePersonSchema, generateWebsiteSchema } from "@/lib/structured-data"
import { POSTS_PER_PAGE } from "@/lib/constants"
import { PostsPagination } from "@/components/posts-pagination"

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const params = await searchParams
  const currentPage = Math.max(1, Number.parseInt(params.page || "1", 10))

  const allPosts = await getAllPosts()
  const totalPosts = allPosts.length
  const totalPages = Math.ceil(totalPosts / POSTS_PER_PAGE)

  const startIndex = (currentPage - 1) * POSTS_PER_PAGE
  const posts = allPosts.slice(startIndex, startIndex + POSTS_PER_PAGE)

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
          {allPosts.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-muted-foreground">No posts available yet.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
                {posts.map((post) => (
                  <article key={post.id}>
                    <PostCardSlider post={post} />
                  </article>
                ))}
              </div>

              {totalPages > 1 && (
                <PostsPagination currentPage={currentPage} totalPages={totalPages} totalPosts={totalPosts} />
              )}
            </>
          )}
        </main>

        <Footer />
      </div>
    </>
  )
}
