import { getPayload } from 'payload'
import config from '@payload-config'
import { headers } from 'next/headers'

export const cmsEnabled = () => process.env.CMS_ENABLED === '1'
export const getCMS = () => getPayload({ config })

export async function getCMSUser() {
  if (!cmsEnabled()) return null
  const payload = await getCMS()
  const { user } = await payload.auth({ headers: await headers() })
  return user
}
