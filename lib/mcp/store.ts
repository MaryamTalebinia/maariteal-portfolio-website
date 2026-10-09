import type { Payload } from 'payload'
import { hash } from './security'

// Credentials are not exposed through Payload REST, GraphQL, or the admin panel.
// Atomic SQL consumption prevents two requests from redeeming the same code/token.
export async function saveCredential(payload: Payload, key: string, kind: string, data: object, expires: Date) {
  await payload.db.pool.query(
    'INSERT INTO mcp_oauth_credentials (key, kind, data, expires_at) VALUES ($1, $2, $3, $4)',
    [hash(key), kind, JSON.stringify(data), expires],
  )
}

export async function readCredential<T>(payload: Payload, key: string, kind: string): Promise<T | null> {
  const { rows } = await payload.db.pool.query(
    'SELECT data FROM mcp_oauth_credentials WHERE key = $1 AND kind = $2 AND expires_at > NOW() AND consumed_at IS NULL',
    [hash(key), kind],
  )
  return rows[0]?.data || null
}

export async function consumeCredential<T>(payload: Payload, key: string, kind: string): Promise<T | null> {
  const { rows } = await payload.db.pool.query(
    'UPDATE mcp_oauth_credentials SET consumed_at = NOW() WHERE key = $1 AND kind = $2 AND expires_at > NOW() AND consumed_at IS NULL RETURNING data',
    [hash(key), kind],
  )
  return rows[0]?.data || null
}

export async function reusedRefresh(payload: Payload, key: string): Promise<number | null> {
  const { rows } = await payload.db.pool.query(
    "SELECT data FROM mcp_oauth_credentials WHERE key = $1 AND kind = 'refresh' AND consumed_at IS NOT NULL AND expires_at > NOW()",
    [hash(key)],
  )
  return rows[0]?.data?.connectionId || null
}

export async function pruneCredentials(payload: Payload) {
  await payload.db.pool.query('DELETE FROM mcp_oauth_credentials WHERE expires_at < NOW()')
}

export async function allowRegistration(payload: Payload) {
  // A durable, global hourly budget bounds unauthenticated registration storage
  // across serverless instances without trusting client-controlled IP headers.
  const bucket = Math.floor(Date.now() / 3_600_000)
  const { rows } = await payload.db.pool.query(
    `INSERT INTO mcp_oauth_credentials (key, kind, data, expires_at)
     VALUES ($1, 'rate', '{"count":1}', $2)
     ON CONFLICT (key) DO UPDATE SET data = jsonb_build_object('count', (mcp_oauth_credentials.data->>'count')::int + 1)
     WHERE (mcp_oauth_credentials.data->>'count')::int < 100 RETURNING key`,
    [hash(`registration:${bucket}`), new Date((bucket + 2) * 3_600_000)],
  )
  return Boolean(rows.length)
}
