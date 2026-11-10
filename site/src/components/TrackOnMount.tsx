'use client'

import { useEffect } from 'react'
import { track } from './analytics'

export function TrackOnMount({ event, params }: { event: string; params?: Record<string, string | undefined> }) {
  useEffect(() => {
    track(event, params)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
