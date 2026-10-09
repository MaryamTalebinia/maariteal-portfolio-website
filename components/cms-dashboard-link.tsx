'use client'

import { Link, useConfig } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

export function CMSDashboardLink() {
  const { config } = useConfig()
  const href = config.routes.admin
  const pathname = usePathname()
  const active = pathname === href || pathname === `${href}/`

  return (
    <Link
      id="nav-dashboard"
      className="nav__link"
      href={href}
      prefetch={false}
      aria-current={active ? 'page' : undefined}
      style={{ marginBottom: 16 }}
    >
      {active && <div className="nav__link-indicator" />}
      <span className="nav__link-label">Dashboard</span>
    </Link>
  )
}
