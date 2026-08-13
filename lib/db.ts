import { neon } from "@neondatabase/serverless"
import { hashPassword } from "./password"

const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL

if (!databaseUrl) {
  throw new Error("CRITICAL: DATABASE_URL environment variable must be set")
}

const sql = neon(databaseUrl)

let dbInitialized = false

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

      for (const post of samplePosts) {
        const result = await sql`
          INSERT INTO posts (title, excerpt, content, cover_image, published, display_order)
          VALUES (${post.title}, ${post.excerpt}, ${post.content}, ${post.coverImage}, ${post.published}, ${post.display_order})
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
