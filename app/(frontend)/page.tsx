import { getAllPosts } from "@/lib/posts"
import { Header } from "@/components/header"
import { EditorialPortfolio } from "@/components/editorial-portfolio"
import { generatePersonSchema, generateWebsiteSchema, generateProfilePageSchema } from "@/lib/structured-data"

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const allPosts = await getAllPosts()
  const personSchema = generatePersonSchema()
  const websiteSchema = generateWebsiteSchema()
  const profilePageSchema = generateProfilePageSchema()

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageSchema) }} />

      <div className="min-h-screen bg-background text-foreground">
        <Header />
        <main>
          <EditorialPortfolio projects={allPosts} />
        </main>
      </div>
    </>
  )
}
