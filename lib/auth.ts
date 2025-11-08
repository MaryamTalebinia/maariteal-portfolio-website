import { sql, initializeDatabase } from "./db"
import bcryptjs from "bcryptjs"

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
  const isValid = await bcryptjs.compare(password, admin.password)

  return isValid ? admin : null
}

export async function updateAdminCredentials(
  adminId: number,
  newUsername: string,
  newPassword?: string,
): Promise<void> {
  await initializeDatabase()

  if (newPassword) {
    const hashedPassword = await bcryptjs.hash(newPassword, 10)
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
