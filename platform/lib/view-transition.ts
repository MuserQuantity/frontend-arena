import { flushSync } from 'react-dom'

/** Applies a state update inside a browser view transition, or directly when that is unsupported or motion is reduced. */
export function viewTransition(update: () => void) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update()
    return
  }
  return document.startViewTransition(() => flushSync(update))
}
