import { getPayload } from 'payload'
import config from '../payload.config'

async function main() {
  const email = process.env.CMS_ADMIN_EMAIL
  const password = process.env.CMS_ADMIN_PASSWORD
  if (!email || !password || password.length < 12) throw new Error('Set CMS_ADMIN_EMAIL and a CMS_ADMIN_PASSWORD of at least 12 characters.')
  const payload = await getPayload({ config })
  try {
    const existing = await payload.find({ collection: 'cms-users', limit: 1 })
    if (existing.totalDocs) throw new Error('An administrator already exists. Manage accounts in /cms.')
    await payload.create({ collection: 'cms-users', data: { email, password } })
    console.log('Payload administrator created.')
  } finally {
    await payload.destroy()
  }
}

main().then(() => process.exit(0)).catch(error => { console.error(error); process.exit(1) })
