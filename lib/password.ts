/**
 * Password hashing utilities using Web Crypto API
 * Compatible with edge runtime and browser environments
 */

const SALT_LENGTH = 16
const KEY_LENGTH = 32
const ITERATIONS = 100000

/**
 * Hash a password using PBKDF2 with Web Crypto API
 */
export async function hashPassword(password: string): Promise<string> {
  // Generate random salt
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH))

  // Convert password to buffer
  const encoder = new TextEncoder()
  const passwordBuffer = encoder.encode(password)

  // Import password as key
  const keyMaterial = await crypto.subtle.importKey("raw", passwordBuffer, "PBKDF2", false, ["deriveBits"])

  // Derive key using PBKDF2
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    KEY_LENGTH * 8,
  )

  // Combine salt and hash
  const hashArray = new Uint8Array(derivedBits)
  const combined = new Uint8Array(salt.length + hashArray.length)
  combined.set(salt)
  combined.set(hashArray, salt.length)

  // Convert to base64
  return btoa(String.fromCharCode(...combined))
}

/**
 * Verify a password against a hash
 * Supports both PBKDF2 hashes and legacy bcrypt hashes
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    // Legacy bcrypt hash detected - return false to trigger migration
    if (hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$")) {
      console.log("[v0] ⚠️ Legacy bcrypt hash detected during login attempt")
      return false
    }

    // PBKDF2 hash format
    // Decode base64 hash
    const combined = Uint8Array.from(atob(hash), (c) => c.charCodeAt(0))

    // Extract salt and hash
    const salt = combined.slice(0, SALT_LENGTH)
    const storedHash = combined.slice(SALT_LENGTH)

    // Convert password to buffer
    const encoder = new TextEncoder()
    const passwordBuffer = encoder.encode(password)

    // Import password as key
    const keyMaterial = await crypto.subtle.importKey("raw", passwordBuffer, "PBKDF2", false, ["deriveBits"])

    // Derive key using PBKDF2
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: ITERATIONS,
        hash: "SHA-256",
      },
      keyMaterial,
      KEY_LENGTH * 8,
    )

    const derivedHash = new Uint8Array(derivedBits)

    // Constant-time comparison
    if (derivedHash.length !== storedHash.length) {
      return false
    }

    let result = 0
    for (let i = 0; i < derivedHash.length; i++) {
      result |= derivedHash[i] ^ storedHash[i]
    }

    return result === 0
  } catch (error) {
    console.error("[v0] Password verification error:", error)
    return false
  }
}
