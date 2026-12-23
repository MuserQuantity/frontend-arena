'use client'

import { useState } from 'react'
import type { BoardResult } from '@/lib/data'
import { cn } from '@/lib/utils'
import { PlaceholderThumb } from '@/components/ledger'

// Native lazy loading can fetch several screens ahead, including cards hidden
// inside horizontal scrollers. Use one observer for the board, not for previews.
let observer: IntersectionObserver | undefined

function observeCard(image: HTMLImageElement | null) {
  if (!image) return
  if (!window.IntersectionObserver) {
    image.src = image.dataset.src!
    return
  }
  observer ??= new IntersectionObserver((entries, loader) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !(target instanceof HTMLImageElement)) continue
      loader.unobserve(target)
      target.src = target.dataset.src!
    }
  }, { rootMargin: '160px 0px' })
  observer.observe(image)
  return () => observer?.unobserve(image)
}

/** A result's screenshot, or a wireframe in the model's color when there is none. */
export function ResultThumb({ result, className, card }: { result: BoardResult; className?: string; card?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (!result.hasThumbnail || failed) return <PlaceholderThumb color={result.model.color} className={className} />
  const url = `/thumbnail/${result.id}`
  return (
    <img
      ref={card ? observeCard : undefined}
      data-src={card ? url : undefined}
      src={card ? undefined : url}
      alt=""
      loading="lazy"
      decoding="async"
      width={640}
      height={400}
      className={cn('object-cover', className)}
      onError={() => setFailed(true)}
    />
  )
}
