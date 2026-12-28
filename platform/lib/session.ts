import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'

export type Viewer = {
  id: string
  name: string
  email: string
  image: string | null
  role: 'admin' | 'user'
}

/**
 * Resolves the signed-in user and re-reads the role from the database on every
 * request, so promoting or demoting an admin takes effect immediately instead
 * of waiting for the session cookie cache to refresh.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const [row] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role,
    })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1)
  if (!row) return null
  return { ...row, role: row.role === 'admin' ? 'admin' : 'user' }
})

export async function requireViewerPage(next: string): Promise<Viewer> {
  const viewer = await getViewer()
  if (!viewer) redirect(`/sign-in?next=${encodeURIComponent(next)}`)
  return viewer
}

export async function requireAdminPage(): Promise<Viewer> {
  const viewer = await requireViewerPage('/admin')
  if (viewer.role !== 'admin') redirect('/')
  return viewer
}

export class AuthError extends Error {}

export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer()
  if (!viewer) throw new AuthError('请先登录')
  return viewer
}

export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireViewer()
  if (viewer.role !== 'admin') throw new AuthError('需要管理员权限')
  return viewer
}
