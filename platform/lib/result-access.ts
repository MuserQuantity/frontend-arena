import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { models, prompts, results, user } from '@/lib/db/schema'
import type { PlatformStatus } from '@/lib/constants'
import { getViewer } from '@/lib/session'

function validResultId(id: number) {
  return Number.isInteger(id) && id > 0 && id <= 2147483647
}

async function canView(row: { userId: string; status: string; promptStatus: string }) {
  const isPublic = row.status === 'approved' && row.promptStatus === 'approved'
  if (isPublic) return { allowed: true as const, isPublic: true }
  const viewer = await getViewer()
  if (!viewer || (viewer.id !== row.userId && viewer.role !== 'admin')) {
    return { allowed: false as const, isPublic: false }
  }
  return { allowed: true as const, isPublic: false }
}

/** HTML and screenshots have identical visibility, but only read the requested payload. */
export async function readResultWithAccess<K extends 'html' | 'thumbnail'>(id: number, field: K) {
  if (!validResultId(id)) return null
  const [row] = await db
    .select({
      content: results[field],
      userId: results.userId,
      status: results.platformStatus,
      promptStatus: prompts.platformStatus,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .where(eq(results.id, id))
    .limit(1)
  if (!row) return null
  const access = await canView(row)
  if (!access.allowed) return null
  return { content: row.content, isPublic: access.isPublic }
}

export async function readResult(id: number, field: 'html' | 'thumbnail') {
  const res = await readResultWithAccess(id, field)
  return res ? res.content : null
}

export type ResultView = {
  id: number
  isPublic: boolean
  status: PlatformStatus
  promptId: number
  promptTitle: string
  promptSummary: string
  promptBody: string
  promptCategory: string
  timeLimitSec: number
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
  createdAt: string
}

/** Fetches result metadata (without HTML/image blobs) with the same visibility rules as `/render/[id]`. */
export async function getResultView(id: number): Promise<ResultView | null> {
  if (!validResultId(id)) return null
  const [row] = await db
    .select({
      id: results.id,
      userId: results.userId,
      status: results.platformStatus,
      promptId: results.promptId,
      promptTitle: prompts.title,
      promptSummary: prompts.summary,
      promptBody: prompts.body,
      promptCategory: prompts.category,
      promptStatus: prompts.platformStatus,
      timeLimitSec: prompts.timeLimitSec,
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
    .where(eq(results.id, id))
    .limit(1)
  if (!row) return null
  const access = await canView(row)
  if (!access.allowed) return null
  return {
    id: row.id,
    isPublic: access.isPublic,
    status: row.status as PlatformStatus,
    promptId: row.promptId,
    promptTitle: row.promptTitle,
    promptSummary: row.promptSummary,
    promptBody: row.promptBody,
    promptCategory: row.promptCategory,
    timeLimitSec: row.timeLimitSec,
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
    createdAt: row.createdAt.toISOString(),
  }
}

/** Reads HTML plus share metadata for `/render/[id]` in a single query. */
export async function readRenderPayload(id: number) {
  if (!validResultId(id)) return null
  const [row] = await db
    .select({
      id: results.id,
      html: results.html,
      userId: results.userId,
      status: results.platformStatus,
      promptTitle: prompts.title,
      promptSummary: prompts.summary,
      promptCategory: prompts.category,
      promptStatus: prompts.platformStatus,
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
    .where(eq(results.id, id))
    .limit(1)
  if (!row) return null
  const access = await canView(row)
  if (!access.allowed) return null
  return {
    html: row.html,
    isPublic: access.isPublic,
    shareInput: {
      id: row.id,
      promptTitle: row.promptTitle,
      promptSummary: row.promptSummary,
      promptCategory: row.promptCategory,
      modelName: row.modelName ?? row.modelId,
      effort: row.effort,
      durationSec: row.durationSec,
      agent: row.agent,
      provider: row.provider,
      authorName: row.authorName ?? '平台',
      hasThumbnail: row.hasThumbnail,
    },
  }
}
