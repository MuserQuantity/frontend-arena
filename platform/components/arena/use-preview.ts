import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { PreviewPrompt } from '@/lib/data'

type Preview = { id: string; compare: boolean }

/**
 * State of a prompt's full-screen preview. A listed prompt's preview puts the result's
 * page in the address bar, and Back closes it. `apply` can animate the change.
 */
export function usePreview(
  prompt: PreviewPrompt | undefined,
  isPublic: boolean,
  apply: (id: string, opening: boolean, update: () => void) => void = (_id, _opening, update) => update(),
) {
  const [preview, setPreview] = useState<Preview | null>(null)
  const shown = useRef('')
  const closing = useRef(false)

  function show(next: Preview | null) {
    if (next) shown.current = next.id
    apply(shown.current, Boolean(next), () => setPreview(next))
  }

  const onPopState = useEffectEvent((event: PopStateEvent) => {
    closing.current = false
    const next: Preview | undefined = event.state?.preview
    if (next && prompt?.results.some((r) => r.id === next.id)) {
      if (!preview) show(next)
    } else if (preview) show(null)
  })
  useEffect(() => {
    if (!isPublic) return
    // A reload keeps the entry's state but loads the result's own page, with no preview open.
    const { preview: stale, ...state } = window.history.state ?? {}
    if (stale) window.history.replaceState(state, '')
    const listener = (event: PopStateEvent) => onPopState(event)
    window.addEventListener('popstate', listener)
    return () => window.removeEventListener('popstate', listener)
  }, [isPublic])

  return {
    preview,
    open(next: Preview) {
      show(next)
      if (isPublic) window.history.pushState({ preview: next }, '', `/r/${next.id}`)
    },
    /** Another result took the first pane. */
    change(id: string) {
      shown.current = id
      if (isPublic) window.history.replaceState({ preview: { ...preview, id } }, '', `/r/${id}`)
    },
    close() {
      if (!isPublic) return show(null)
      // Going back twice would leave the page.
      if (closing.current) return
      closing.current = true
      window.history.back()
    },
  }
}
