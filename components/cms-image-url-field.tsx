'use client'

import { TextField, useFormFields } from '@payloadcms/ui'
import type { TextFieldClientProps } from 'payload'
import { useEffect, useState } from 'react'
import styles from './cms-inputs.module.css'

export function CMSImageURLField(props: TextFieldClientProps) {
  const value = useFormFields(([fields]) => fields[props.path]?.value)
  const [expanded, setExpanded] = useState(Boolean(value))
  useEffect(() => { if (value) setExpanded(true) }, [value])
  return <details className={styles.details} open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary>{value ? 'Image link' : 'Use an image link instead'}</summary>
    <TextField {...props} />
  </details>
}
