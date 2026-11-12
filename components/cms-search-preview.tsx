'use client'

import { useFormFields } from '@payloadcms/ui'
import styles from './cms-inputs.module.css'

export function CMSSearchPreview() {
  const customTitle = useFormFields(([fields]) => fields.meta_title?.value)
  const title = useFormFields(([fields]) => fields.title?.value)
  const description = useFormFields(([fields]) => fields.meta_description?.value || fields.excerpt?.value)
  const previewTitle = typeof customTitle === 'string' && customTitle.trim()
    ? customTitle.trim()
    : typeof title === 'string' && title.trim() ? `${title.trim()} | Maariteal` : 'Your title appears here'
  return <section className={styles.preview} aria-label="Search preview">
    <div className={styles.caption}>Search preview · optional</div>
    <h3 className={styles.previewTitle} data-cms-search-title>{previewTitle}</h3>
    <p className={styles.previewDescription}>{typeof description === 'string' && description ? description : 'Add a short summary to describe this in search results.'}</p>
  </section>
}
