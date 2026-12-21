/**
 * Generated HTML is untrusted. It is served with a CSP `sandbox` directive
 * (opaque origin: no cookies, no same-origin DOM access) and no network access,
 * and the embedding iframe also omits `allow-same-origin`.
 */
const basePolicy = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' blob:",
  "style-src 'unsafe-inline'",
  'img-src data: blob:',
  'font-src data:',
  'media-src data: blob:',
  "connect-src 'none'",
  "frame-src 'none'",
  'worker-src blob:',
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  'sandbox allow-scripts allow-pointer-lock allow-modals allow-popups',
]

export function sandboxPolicy() {
  return process.env.NODE_ENV === 'production'
    ? [...basePolicy, "frame-ancestors 'self'"].join('; ')
    : basePolicy.join('; ')
}

/**
 * Opaque-origin documents throw on localStorage access, which crashes many
 * generated apps that persist state. Swap in an in-memory Storage so they run.
 */
const STORAGE_SHIM = `<script>(function(){function m(){var d={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d={}},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}}["localStorage","sessionStorage"].forEach(function(n){try{window[n].getItem("_")}catch(e){try{Object.defineProperty(window,n,{value:m(),configurable:true})}catch(_){}}})})();</script>`

export function injectStorageShim(html: string): string {
  const headMatch = html.match(/<head[^>]*>/i)
  if (headMatch?.index !== undefined) {
    const at = headMatch.index + headMatch[0].length
    return html.slice(0, at) + STORAGE_SHIM + html.slice(at)
  }
  const htmlMatch = html.match(/<html[^>]*>/i)
  if (htmlMatch?.index !== undefined) {
    const at = htmlMatch.index + htmlMatch[0].length
    return html.slice(0, at) + STORAGE_SHIM + html.slice(at)
  }
  const doctype = html.match(/<!doctype[^>]*>/i)
  if (doctype?.index !== undefined) {
    const at = doctype.index + doctype[0].length
    return html.slice(0, at) + STORAGE_SHIM + html.slice(at)
  }
  return STORAGE_SHIM + html
}

export function sandboxedDocument(body: string | null, status = 200) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': sandboxPolicy(),
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
