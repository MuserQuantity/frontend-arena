import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import type { BoardResult, PreviewPrompt } from '@/lib/data'
import { formatResultShareMeta } from '@/lib/share'
import { useI18n } from '@/components/i18n/provider'

type Preview = { id: string; compare: boolean }

/** pushState changes the address but doesn't load the result page's share tags. */
export function usePreviewShare(prompt: PreviewPrompt, run: BoardResult, syncPage: boolean) {
  const { locale } = useI18n()
  const meta = useMemo(() => {
    if (prompt.status !== 'approved' || run.status !== 'approved') return null
    return formatResultShareMeta({
      ...run,
      modelName: run.model.name,
      promptTitle: prompt.title,
      promptHidden: false,
      promptSummary: prompt.summary,
      promptCategory: prompt.category,
    }, locale)
  }, [prompt, run, locale])

  useEffect(() => {
    if (!syncPage || !meta) return
    const fields: Record<string, string> = {
      description: meta.description,
      'og:title': meta.title,
      'og:description': meta.description,
      'og:url': meta.pageUrl,
      'og:image': meta.imageUrl,
      'og:image:width': String(meta.imageWidth),
      'og:image:height': String(meta.imageHeight),
      'og:image:type': meta.imageType,
      'og:image:alt': meta.title,
      'twitter:title': meta.title,
      'twitter:description': meta.description,
      'twitter:image': meta.imageUrl,
    }
    const original = new Map<HTMLMetaElement, string>()
    for (const tag of document.head.querySelectorAll('meta')) {
      const key = tag.getAttribute('property') ?? tag.name
      if (!Object.hasOwn(fields, key)) continue
      original.set(tag, tag.content)
      tag.content = fields[key]
    }
    const title = document.title
    document.title = meta.fullTitle
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    const href = canonical?.href
    if (canonical) canonical.href = meta.pageUrl

    return () => {
      for (const [tag, content] of original) tag.content = content
      if (document.title === meta.fullTitle) document.title = title
      if (canonical && href) canonical.href = href
    }
  }, [meta, syncPage])

  return meta
}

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
