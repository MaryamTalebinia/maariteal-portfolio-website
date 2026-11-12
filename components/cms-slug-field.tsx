'use client'

import { TextField, useFormFields } from '@payloadcms/ui'
import type { TextFieldClientProps } from 'payload'
import { slugFromTitle } from '@/lib/project-url'
import styles from './cms-inputs.module.css'

/** Allow an empty input; the server generates and validates the stored slug. */
function SlugField(props: TextFieldClientProps & { prefix?: string }) {
  const value = useFormFields(([fields]) => fields[props.path]?.value)
  const title = useFormFields(([fields]) => fields.title?.value)
  const parent = useFormFields(([fields]) => fields.parent?.value)
  const project = useFormFields(([fields]) => fields.project?.value)
  const segment = typeof value === 'string' && value ? value : typeof title === 'string' && title ? slugFromTitle(title) : null
  return <div className={styles.address}>
    <div className={styles.caption}>Website link</div>
    <code className={styles.path} data-cms-url-preview>{segment ? `${props.prefix || (parent || project ? '/…' : '')}/${segment}` : 'Generated from your title on save'}</code>
    <details className={styles.details}>
      <summary>Customize link</summary>
      <TextField {...props} field={{ ...props.field, required: false }} validate={value =>
        !value || typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true : 'Use lowercase letters, numbers and hyphens.'
      } />
    </details>
  </div>
}

export function CMSSlugField(props: TextFieldClientProps) {
  return <SlugField {...props} />
}

export function CMSBlogSlugField(props: TextFieldClientProps) {
  return <SlugField {...props} prefix="/blog" />
}
