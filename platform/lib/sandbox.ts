import { SITE_NAME } from '@/lib/constants'
import type { ResultShareMeta } from '@/lib/share'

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

function injectIntoHead(html: string, snippet: string): string {
  const headMatch = html.match(/<head[^>]*>/i)
  if (headMatch?.index !== undefined) {
    const at = headMatch.index + headMatch[0].length
    return html.slice(0, at) + snippet + html.slice(at)
  }
  const htmlMatch = html.match(/<html[^>]*>/i)
  if (htmlMatch?.index !== undefined) {
    const at = htmlMatch.index + htmlMatch[0].length
    return html.slice(0, at) + snippet + html.slice(at)
  }
  const doctype = html.match(/<!doctype[^>]*>/i)
  if (doctype?.index !== undefined) {
    const at = doctype.index + doctype[0].length
    return html.slice(0, at) + snippet + html.slice(at)
  }
  return snippet + html
}

export function injectStorageShim(html: string): string {
  return injectIntoHead(html, STORAGE_SHIM)
}

function escapeAttr(value: string): string {
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * Adds purely declarative OpenGraph / description metadata for publicly listed
 * results so direct `/render/[id]` shares still show title, description and cover
 * without relaxing CSP or sandbox rules.
 */
export function injectShareMeta(html: string, meta: ResultShareMeta): string {
  const titleTag = /<title\b/i.test(html) ? '' : `<title>${escapeAttr(meta.fullTitle)}</title>`
  const tags = [
    titleTag,
    `<meta name="description" content="${escapeAttr(meta.description)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}">`,
    `<meta property="og:title" content="${escapeAttr(meta.title)}">`,
    `<meta property="og:description" content="${escapeAttr(meta.description)}">`,
    `<meta property="og:url" content="${escapeAttr(meta.pageUrl)}">`,
    `<meta property="og:image" content="${escapeAttr(meta.imageUrl)}">`,
    `<meta property="og:image:width" content="${meta.imageWidth}">`,
    `<meta property="og:image:height" content="${meta.imageHeight}">`,
    `<meta property="og:image:type" content="${escapeAttr(meta.imageType)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(meta.title)}">`,
    `<meta name="twitter:description" content="${escapeAttr(meta.description)}">`,
    `<meta name="twitter:image" content="${escapeAttr(meta.imageUrl)}">`,
    `<link rel="canonical" href="${escapeAttr(meta.pageUrl)}">`,
  ].join('')
  return injectIntoHead(html, tags)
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
