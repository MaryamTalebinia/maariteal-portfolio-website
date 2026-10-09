import { neon } from "@neondatabase/serverless"
import { hashPassword } from "./password"

const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL
const previewFallback = process.env.PORTFOLIO_PREVIEW_FALLBACK === "1"
const isValidDatabaseUrl = databaseUrl?.startsWith("postgres://") || databaseUrl?.startsWith("postgresql://")

if (!isValidDatabaseUrl && !previewFallback && process.env.CMS_ENABLED !== "1") {
  throw new Error("CRITICAL: DATABASE_URL environment variable must be set")
}

const previewPosts = [
  {
    id: 1,
    title: "DORSA",
    excerpt: "Generative campaign direction and refined brand imagery.",
    content: "Portfolio preview item.",
    cover_image: "https://picsum.photos/seed/maariteal-fashion-01/900/1200",
    published: true,
    display_order: 0,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 2,
    title: "FASHION STUDIES",
    excerpt: "Editorial AI image-making for styling, form and atmosphere.",
    content: "Portfolio preview item.",
    cover_image: "https://picsum.photos/seed/maariteal-fashion-02/900/1200",
    published: true,
    display_order: 1,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 3,
    title: "BRAND WORLDS",
    excerpt: "Identity-led visual systems shaped through generative production.",
    content: "Portfolio preview item.",
    cover_image: "https://picsum.photos/seed/maariteal-brand-03/900/1200",
    published: true,
    display_order: 2,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 4,
    title: "ARCHIVE TESTS",
    excerpt: "Studies, visual research and experimental image systems.",
    content: "Portfolio preview item.",
    cover_image: "https://picsum.photos/seed/maariteal-archive-04/900/1200",
    published: true,
    display_order: 3,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 5,
    title: "PRODUCT IMAGERY",
    excerpt: "Composed product visuals with quiet luxury direction.",
    content: "Portfolio preview item.",
    cover_image: "https://picsum.photos/seed/maariteal-product-05/900/1200",
    published: true,
    display_order: 4,
    created_at: new Date(),
    updated_at: new Date(),
  },
  {
    id: 6,
    title: "VISUAL CULTURE",
    excerpt: "Experimental image-making across fashion, AI and graphics.",
    content: "Portfolio preview item.",
    cover_image: "https://picsum.photos/seed/maariteal-culture-06/900/1200",
    published: true,
    display_order: 5,
    created_at: new Date(),
    updated_at: new Date(),
  },
]

const previewSql = async (strings: TemplateStringsArray): Promise<Record<string, any>[]> => {
  const query = strings.join(" ").toLowerCase()
  if (query.includes("from posts")) return previewPosts
  if (query.includes("from post_images")) return []
  return []
}

const sql = previewFallback ? previewSql : neon(databaseUrl || "postgresql://unused:unused@localhost/unused")

let dbInitialized = previewFallback

export async function initializeDatabase() {
  if (dbInitialized) return

  try {
    console.log("[v0] Initializing database tables...")

    // Create admins table
    await sql`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    // Create posts table
    await sql`
      CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        excerpt TEXT,
        content TEXT NOT NULL,
        cover_image TEXT,
        published BOOLEAN DEFAULT false,
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    // Create post_images table
    await sql`
      CREATE TABLE IF NOT EXISTS post_images (
        id SERIAL PRIMARY KEY,
        post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
        image_url TEXT NOT NULL,
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    await sql`
      CREATE TABLE IF NOT EXISTS admin_settings (
        id SERIAL PRIMARY KEY,
        setting_key VARCHAR(255) UNIQUE NOT NULL,
        setting_value TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    // Check if admin exists
    const adminCheck = await sql`SELECT * FROM admins LIMIT 1`

    if (adminCheck.length === 0) {
      const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || "admin123"
      const hashedPassword = await hashPassword(defaultPassword)
      await sql`
        INSERT INTO admins (username, password)
        VALUES ('admin', ${hashedPassword})
      `
      console.warn(
        "[v0] ⚠️  SECURITY WARNING: Created default admin user with username 'admin'. " +
          "PLEASE CHANGE THE PASSWORD IMMEDIATELY in the admin settings!",
      )

      if (!process.env.DEFAULT_ADMIN_PASSWORD) {
        console.warn(
          "[v0] ⚠️  Using default password 'admin123'. Set DEFAULT_ADMIN_PASSWORD environment variable for custom initial password.",
        )
      }
    } else {
      const admin = adminCheck[0]
      if (admin.password.startsWith("$2a$") || admin.password.startsWith("$2b$") || admin.password.startsWith("$2y$")) {
        console.warn("[v0] ⚠️  Detected legacy bcrypt password. Resetting to default password for security.")
        const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || "admin123"
        const hashedPassword = await hashPassword(defaultPassword)

        // Execute the update and verify it worked
        const updateResult = await sql`
          UPDATE admins 
          SET password = ${hashedPassword}, updated_at = CURRENT_TIMESTAMP 
          WHERE username = 'admin'
          RETURNING username, password
        `

        console.log("[v0] Password reset result:", updateResult.length > 0 ? "Success" : "Failed")
        console.warn("[v0] ⚠️  Admin password has been reset to default. Please log in and change it in settings.")
      }
    }

    // Check if sample posts exist
    const postCheck = await sql`SELECT * FROM posts LIMIT 1`

    if (postCheck.length === 0) {
      // Insert sample posts with random picsum images
      const samplePosts = [
        {
          title: "Creative Journey",
          excerpt: "Exploring new horizons in digital art",
          content: "A deep dive into my creative process and inspirations.",
          coverImage: "https://picsum.photos/seed/1/600/400",
          published: true,
        },
        {
          title: "Design Philosophy",
          excerpt: "Minimalism meets functionality",
          content: "Understanding the balance between aesthetics and usability.",
          coverImage: "https://picsum.photos/seed/2/550/450",
          published: true,
        },
        {
          title: "Illustration Series",
          excerpt: "Character studies and world building",
          content: "Behind the scenes of my latest illustration project.",
          coverImage: "https://picsum.photos/seed/3/650/500",
          published: true,
        },
        {
          title: "Color Theory",
          excerpt: "The psychology of color in design",
          content: "How color choices impact user experience and emotions.",
          coverImage: "https://picsum.photos/seed/4/500/400",
          published: true,
        },
        {
          title: "UI Experiments",
          excerpt: "Pushing boundaries in interface design",
          content: "Experimental approaches to modern web interfaces.",
          coverImage: "https://picsum.photos/seed/5/700/450",
          published: true,
        },
        {
          title: "Digital Landscapes",
          excerpt: "Creating immersive environments",
          content: "Techniques for building atmospheric digital scenes.",
          coverImage: "https://picsum.photos/seed/6/600/500",
          published: false,
        },
      ]

      for (const [displayOrder, post] of samplePosts.entries()) {
        const result = await sql`
          INSERT INTO posts (title, excerpt, content, cover_image, published, display_order)
          VALUES (${post.title}, ${post.excerpt}, ${post.content}, ${post.coverImage}, ${post.published}, ${displayOrder})
          RETURNING id
        `

        // Add gallery images for first 3 posts
        if (result[0].id <= 3) {
          const galleryImages = [
            `https://picsum.photos/seed/${result[0].id}a/400/300`,
            `https://picsum.photos/seed/${result[0].id}b/500/400`,
            `https://picsum.photos/seed/${result[0].id}c/450/350`,
          ]

          for (let i = 0; i < galleryImages.length; i++) {
            await sql`
              INSERT INTO post_images (post_id, image_url, display_order)
              VALUES (${result[0].id}, ${galleryImages[i]}, ${i})
            `
          }
        }
      }
    }

    try {
      await sql`
        ALTER TABLE post_images 
        ADD COLUMN IF NOT EXISTS alt_text TEXT
      `
      console.log("[v0] Added alt_text column to post_images table")
    } catch (error) {
      console.log("[v0] alt_text column might already exist:", error)
    }

    try {
      await sql`
        ALTER TABLE posts 
        ADD COLUMN IF NOT EXISTS meta_title VARCHAR(255),
        ADD COLUMN IF NOT EXISTS meta_description TEXT,
        ADD COLUMN IF NOT EXISTS meta_keywords TEXT,
        ADD COLUMN IF NOT EXISTS seo_language VARCHAR(10) DEFAULT 'en'
      `
      console.log("[v0] Added SEO columns to posts table")
    } catch (error) {
      console.log("[v0] SEO columns might already exist:", error)
    }

    try {
      await sql`
        ALTER TABLE posts
        ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0
      `

      // Update existing posts to have sequential display_order
      await sql`
        UPDATE posts
        SET display_order = id
        WHERE display_order = 0 OR display_order IS NULL
      `

      console.log("[v0] Added display_order column to posts table")
    } catch (error) {
      // Column might already exist, ignore error
      console.log("[v0] display_order column already exists or error:", error)
    }

    try {
      await sql`
        ALTER TABLE posts
        ADD COLUMN IF NOT EXISTS youtube_url TEXT
      `
      console.log("[v0] Added youtube_url column to posts table")
    } catch (error) {
      console.log("[v0] youtube_url column already exists or error:", error)
    }

    dbInitialized = true
    console.log("[v0] Database initialized successfully!")
  } catch (error) {
    console.error("[v0] Database initialization error:", error)
    throw error
  }
}

export { sql }
