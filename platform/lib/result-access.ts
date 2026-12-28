import { eq, sql } from 'drizzle-orm'
import { privatePromptDraft } from '@/lib/data'
import { db } from '@/lib/db'
import { models, prompts, results, user } from '@/lib/db/schema'
import type { PlatformStatus } from '@/lib/constants'
import { PUBLIC_ID } from '@/lib/public-id'
import { getViewer } from '@/lib/session'

async function canView(row: { userId: string; status: string; promptStatus: string }) {
  const isPublic = row.status === 'approved' && row.promptStatus === 'approved'
  if (isPublic) return { isPublic, viewer: null }
  const viewer = await getViewer()
  if (!viewer || (viewer.id !== row.userId && viewer.role !== 'admin')) return null
  return { isPublic, viewer }
}

/** HTML and screenshots have identical visibility, but only read the requested payload. */
export async function readResultWithAccess<K extends 'html' | 'thumbnail'>(id: string, field: K) {
  if (!PUBLIC_ID.test(id)) return null
  const [row] = await db
    .select({
      content: results[field],
      userId: results.userId,
      status: results.platformStatus,
      promptStatus: prompts.platformStatus,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .where(eq(results.publicId, id))
    .limit(1)
  if (!row) return null
  const access = await canView(row)
  if (!access) return null
  return { content: row.content, isPublic: access.isPublic }
}

export async function readResult(id: string, field: 'html' | 'thumbnail') {
  const res = await readResultWithAccess(id, field)
  return res ? res.content : null
}

export type ResultView = {
  id: string
  isPublic: boolean
  status: PlatformStatus
  promptId: string
  promptTitle: string
  promptHidden: boolean
  promptSummary: string
  promptBody: string | null
  promptCategory: string
  model: {
    id: string
    name: string
    vendor: string
    color: string
    icon: string
  }
  hasThumbnail: boolean
  durationSec: number
  effort: string
  agent: string
  provider: string
  notes: string
  authorName: string
  authorNameKey: '平台' | null
  createdAt: string
}

/** Fetches result metadata (without HTML/image blobs) with the same visibility rules as `/render/[id]`. */
export async function getResultView(id: string): Promise<ResultView | null> {
  if (!PUBLIC_ID.test(id)) return null
  const [row] = await db
    .select({
      id: results.publicId,
      userId: results.userId,
      status: results.platformStatus,
      promptId: prompts.publicId,
      promptOwner: prompts.ownerId,
      privatePromptDraft,
      promptTitle: prompts.title,
      promptSummary: prompts.summary,
      promptBody: sql<string | null>`case when ${results.platformStatus} <> 'approved'
        or ${prompts.platformStatus} <> 'approved' then ${prompts.body} end`,
      promptCategory: prompts.category,
      promptStatus: prompts.platformStatus,
      modelId: results.modelId,
      modelName: models.name,
      modelVendor: models.vendor,
      modelColor: models.color,
      modelIcon: models.icon,
      hasThumbnail: sql<boolean>`${results.thumbnail} is not null`,
      durationSec: results.durationSec,
      effort: results.effort,
      agent: results.agent,
      provider: results.provider,
      notes: results.notes,
      authorName: user.name,
      createdAt: results.createdAt,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .leftJoin(models, eq(models.id, results.modelId))
    .leftJoin(user, eq(user.id, results.userId))
    .where(eq(results.publicId, id))
    .limit(1)
  if (!row) return null
  const access = await canView(row)
  if (!access) return null
  // Neither a result nor a historical review grants access to a later personal draft.
  const showPrompt =
    row.promptStatus === 'approved' ||
    access.viewer?.id === row.promptOwner ||
    (access.viewer?.role === 'admin' && !row.privatePromptDraft)
  return {
    id: row.id,
    isPublic: access.isPublic,
    status: row.status as PlatformStatus,
    promptId: showPrompt ? row.promptId : '',
    promptTitle: showPrompt ? row.promptTitle : '未公开提示词',
    promptHidden: !showPrompt,
    promptSummary: showPrompt ? row.promptSummary : '',
    promptBody: showPrompt ? row.promptBody : null,
    promptCategory: showPrompt ? row.promptCategory : '',
    model: {
      id: row.modelId,
      name: row.modelName ?? row.modelId,
      vendor: row.modelVendor ?? '',
      color: row.modelColor ?? '#71717a',
      icon: row.modelIcon ?? '',
    },
    hasThumbnail: row.hasThumbnail,
    durationSec: row.durationSec,
    effort: row.effort,
    agent: row.agent,
    provider: row.provider,
    notes: row.notes,
    authorName: row.authorName ?? '平台',
    authorNameKey: row.authorName == null ? ('平台' as const) : null,
    createdAt: row.createdAt.toISOString(),
  }
}

/** Reads HTML plus share metadata for `/render/[id]` in a single query. */
export async function readRenderPayload(id: string) {
  if (!PUBLIC_ID.test(id)) return null
  const [row] = await db
    .select({
      id: results.publicId,
      html: results.html,
      userId: results.userId,
      status: results.platformStatus,
      promptTitle: prompts.title,
      promptSummary: prompts.summary,
      promptCategory: prompts.category,
      promptStatus: prompts.platformStatus,
      promptOwner: prompts.ownerId,
      privatePromptDraft,
      modelId: results.modelId,
      modelName: models.name,
      hasThumbnail: sql<boolean>`${results.thumbnail} is not null`,
      durationSec: results.durationSec,
      effort: results.effort,
      agent: results.agent,
      provider: results.provider,
      authorName: user.name,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .leftJoin(models, eq(models.id, results.modelId))
    .leftJoin(user, eq(user.id, results.userId))
    .where(eq(results.publicId, id))
    .limit(1)
  if (!row) return null
  const access = await canView(row)
  if (!access) return null
  const showPrompt =
    row.promptStatus === 'approved' ||
    access.viewer?.id === row.promptOwner ||
    (access.viewer?.role === 'admin' && !row.privatePromptDraft)
  return {
    html: row.html,
    isPublic: access.isPublic,
    shareInput: {
      id: row.id,
      promptTitle: row.promptTitle,
      promptHidden: !showPrompt,
      promptSummary: showPrompt ? row.promptSummary : '',
      promptCategory: showPrompt ? row.promptCategory : '',
      modelName: row.modelName ?? row.modelId,
      effort: row.effort,
      durationSec: row.durationSec,
      agent: row.agent,
      provider: row.provider,
      authorName: row.authorName ?? '平台',
      authorNameKey: row.authorName == null ? ('平台' as const) : null,
      hasThumbnail: row.hasThumbnail,
    },
  }
}
