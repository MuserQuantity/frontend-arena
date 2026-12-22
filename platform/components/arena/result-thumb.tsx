'use client'

import { useState } from 'react'
import type { BoardResult } from '@/lib/data'
import { cn } from '@/lib/utils'
import { PlaceholderThumb } from '@/components/ledger'

/** A result's screenshot, or a wireframe in the model's color when there is none. */
export function ResultThumb({ result, className }: { result: BoardResult; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (!result.hasThumbnail || failed) return <PlaceholderThumb color={result.model.color} className={className} />
  return (
    <img
      src={`/thumbnail/${result.id}`}
      alt=""
      loading="lazy"
      width={640}
      height={400}
      className={cn('object-cover', className)}
      onError={() => setFailed(true)}
    />
  )
}
