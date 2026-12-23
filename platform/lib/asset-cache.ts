import { hash } from 'node:crypto'

/** Only call after checking both listing statuses. An unlisting must also revoke cache hits. */
export function revalidateAsset(request: Request, headers: Headers, type: string, content: string | Buffer) {
  const tag = `"${type}-${hash('sha256', content, 'base64url')}"`
  headers.set('ETag', `W/${tag}`)
  headers.set('Cache-Control', type === 'html' ? 'private, no-cache' : 'public, no-cache, must-revalidate')
  const validators = request.headers.get('if-none-match')?.split(',') ?? []
  if (validators.some((value) => value.trim() === '*' || value.trim().replace(/^W\//, '') === tag)) {
    return new Response(null, { status: 304, headers })
  }
}
