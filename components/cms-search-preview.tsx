'use client'

import { useFormFields } from '@payloadcms/ui'
import styles from './cms-inputs.module.css'

export function CMSSearchPreview() {
  const title = useFormFields(([fields]) => fields.meta_title?.value || fields.title?.value)
  const description = useFormFields(([fields]) => fields.meta_description?.value || fields.excerpt?.value)
  return <section className={styles.preview} aria-label="Search preview">
    <div className={styles.caption}>Search preview · optional</div>
    <h3 className={styles.previewTitle} data-cms-search-title>{typeof title === 'string' && title ? title : 'Your title appears here'}</h3>
    <p className={styles.previewDescription}>{typeof description === 'string' && description ? description : 'Add a short summary to describe this in search results.'}</p>
  </section>
}
