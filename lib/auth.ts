import { sql, initializeDatabase } from "./db"
import { verifyPassword, hashPassword } from "./password"

export interface Admin {
  id: number
  username: string
  password: string
  created_at: Date
  updated_at: Date
}

export async function verifyAdmin(username: string, password: string): Promise<Admin | null> {
  await initializeDatabase()

  const admins = await sql`
    SELECT * FROM admins 
    WHERE username = ${username}
  `

  if (admins.length === 0) return null

  const admin = admins[0] as Admin

  if (admin.password.startsWith("$2a$") || admin.password.startsWith("$2b$") || admin.password.startsWith("$2y$")) {
    console.log("[v0] ⚠️ Legacy bcrypt password detected for user:", username)

    // Check if user is trying to login with default password
    const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || "admin123"
    if (password === defaultPassword) {
      console.log("[v0] ✅ Migrating legacy password to PBKDF2 format")

      // Hash the password using PBKDF2 and update the database
      const newHash = await hashPassword(password)
      await sql`
        UPDATE admins 
        SET password = ${newHash}, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ${admin.id}
      `

      console.log("[v0] ✅ Password migration successful. User can now login.")
      return { ...admin, password: newHash }
    } else {
      console.log("[v0] ❌ Legacy password migration required. Please use the default password to login.")
      console.log("[v0] Default password is:", defaultPassword)
      return null
    }
  }

  // Normal PBKDF2 password verification
  const isValid = await verifyPassword(password, admin.password)

  return isValid ? admin : null
}

export async function updateAdminCredentials(
  adminId: number,
  newUsername: string,
  newPassword?: string,
): Promise<void> {
  await initializeDatabase()

  if (newPassword) {
    const hashedPassword = await hashPassword(newPassword)
    await sql`
      UPDATE admins 
      SET username = ${newUsername},
          password = ${hashedPassword},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${adminId}
    `
  } else {
    await sql`
      UPDATE admins 
      SET username = ${newUsername},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${adminId}
    `
  }
}

export async function getAdminById(id: number): Promise<Admin | null> {
  await initializeDatabase()

  const admins = await sql`
    SELECT * FROM admins 
    WHERE id = ${id}
  `

  return admins.length > 0 ? (admins[0] as Admin) : null
}
