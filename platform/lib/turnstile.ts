type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const LOAD_TIMEOUT_MS = 15_000

let loading: Promise<Turnstile> | undefined

/** Loads the Turnstile script once. A failed load is forgotten, so the next call tries again. */
export function loadTurnstile() {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      clearTimeout(timer)
      script.remove()
      loading = undefined
      reject(new Error('Turnstile did not load'))
    }
    // A blocked network can leave the request hanging without an error event.
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS)
    script.src = SCRIPT
    script.onerror = fail
    script.onload = () => {
      if (!window.turnstile) return fail()
      clearTimeout(timer)
      resolve(window.turnstile)
    }
    document.head.append(script)
  })
  return loading
}

/** Runs one check in `container` and returns its single-use token. */
export async function getTurnstileToken(container: HTMLElement, sitekey: string, onInteractive: () => void) {
  const turnstile = await loadTurnstile()
  let id: string | undefined
  try {
    return await new Promise<string>((resolve, reject) => {
      id = turnstile.render(container, {
        sitekey,
        language: 'zh-cn',
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        size: 'flexible',
        appearance: 'interaction-only',
        retry: 'never',
        callback: resolve,
        'before-interactive-callback': onInteractive,
        'unsupported-callback': () => reject(new Error('Turnstile does not support this browser')),
        'error-callback': (code: string) => {
          reject(new Error(`Turnstile error ${code}`))
          return true
        },
      })
    })
  } finally {
    if (id) turnstile.remove(id)
  }
}
