'use client'

import { useEffect, useRef, useState } from 'react'

/** Runs a result's page in a sandbox. */
export function RenderFrame({
  id,
  title,
  className,
  onLoad,
}: {
  id: string
  title: string
  className?: string
  onLoad: () => void
}) {
  // A page that starts before the browser has sized the iframe reads a 0×0 window and gets no
  // resize event later, which leaves canvas scenes blank. Load it once the iframe has a size.
  const ref = useRef<HTMLIFrameElement>(null)
  const [sized, setSized] = useState(false)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (!entry.contentRect.width || !entry.contentRect.height) return
      observer.disconnect()
      setSized(true)
    })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <iframe
      ref={ref}
      title={title}
      src={sized ? `/render/${id}` : undefined}
      sandbox="allow-scripts allow-pointer-lock allow-modals allow-popups"
      referrerPolicy="no-referrer"
      // The empty iframe fires a load event too.
      onLoad={() => sized && onLoad()}
      className={className}
    />
  )
}
