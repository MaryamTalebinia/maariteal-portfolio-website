import { getAllPosts } from "@/lib/posts"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { PostCardSlider } from "@/components/post-card-slider"
import { generatePersonSchema, generateWebsiteSchema, generateProfilePageSchema } from "@/lib/structured-data"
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
  const profilePageSchema = generateProfilePageSchema()

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageSchema) }} />

      <div className="min-h-screen bg-background">
        <Header />

        <main className="max-w-7xl mx-auto px-6 md:px-8 py-16">
          {/* Brief intro for context and AEO */}
          <div className="mb-14 max-w-lg">
            <p className="font-mono text-xs tracking-wider text-muted-foreground leading-loose">
              Exploring the intersection of computational systems,
              <br className="hidden sm:block" />
              algorithmic form, and visual art.
            </p>
          </div>

          {/* Work section header */}
          <div className="mb-8 flex items-center gap-4">
            <span className="text-[0.6rem] font-mono tracking-[0.4em] text-primary uppercase shrink-0">
              Selected Work
            </span>
            <div className="flex-1 h-px bg-border/50" />
          </div>

          {allPosts.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-xs font-mono text-muted-foreground tracking-wider">No work available yet.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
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
