import { and, asc, desc, eq, inArray, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { modelRequests, models, prompts, results, reviews, user } from '@/lib/db/schema'
import { CATEGORIES, type PlatformStatus } from '@/lib/constants'

export type BoardModel = {
  id: string
  name: string
  vendor: string
  icon: string
  color: string
  releaseDate: string
}

export type BoardResult = {
  id: number
  model: Pick<BoardModel, 'id' | 'name' | 'color' | 'icon'>
  hasThumbnail: boolean
  durationSec: number
  effort: string
  agent: string
  provider: string
  notes: string
  status: PlatformStatus
  authorName: string
  createdAt: string
}

export type BoardPrompt = {
  id: number
  title: string
  summary: string
  body: string
  category: string
  timeLimitSec: number
  status: PlatformStatus
  ownerName: string
  results: BoardResult[]
}

const resultColumns = {
  id: results.id,
  promptId: results.promptId,
  model: { id: models.id, name: models.name, color: models.color, icon: models.icon },
  hasThumbnail: sql<boolean>`${results.thumbnail} is not null`,
  durationSec: results.durationSec,
  effort: results.effort,
  agent: results.agent,
  provider: results.provider,
  notes: results.notes,
  status: results.platformStatus,
  createdAt: results.createdAt,
  authorName: user.name,
}

type ResultRow = Omit<BoardResult, 'status' | 'createdAt' | 'authorName'> & {
  promptId: number
  status: string
  createdAt: Date
  authorName: string | null
}

function resultsByPrompt(rows: ResultRow[]) {
  const byPrompt = new Map<number, BoardResult[]>()
  for (const { promptId, ...r } of rows) {
    let group = byPrompt.get(promptId)
    if (!group) byPrompt.set(promptId, (group = []))
    group.push({
      ...r,
      status: r.status as PlatformStatus,
      authorName: r.authorName ?? '平台',
      createdAt: r.createdAt.toISOString(),
    })
  }
  return byPrompt
}

// ISO dates (including month-only releases) sort lexically. Unknown dates go last.
const modelOrder = [
  sql`case when ${models.releaseDate} ~ '^[0-9]{4}(-[0-9]{2}){0,2}$' then ${models.releaseDate} end desc nulls last`,
  asc(models.sortOrder),
  asc(models.name),
  asc(models.id),
]

export async function getActiveModels(): Promise<BoardModel[]> {
  return db
    .select({
      id: models.id,
      name: models.name,
      vendor: models.vendor,
      icon: models.icon,
      color: models.color,
      releaseDate: models.releaseDate,
    })
    .from(models)
    .where(eq(models.status, 'active'))
    .orderBy(...modelOrder)
}

export async function getPlatformBoard(filter: { category?: string; promptId?: number } = {}): Promise<BoardPrompt[]> {
  const promptRows = await db
    .select({
      id: prompts.id,
      title: prompts.title,
      summary: prompts.summary,
      body: prompts.body,
      category: prompts.category,
      timeLimitSec: prompts.timeLimitSec,
      status: prompts.platformStatus,
      ownerName: user.name,
    })
    .from(prompts)
    .leftJoin(user, eq(user.id, prompts.ownerId))
    .where(
      and(
        eq(prompts.platformStatus, 'approved'),
        filter.category ? eq(prompts.category, filter.category) : undefined,
        filter.promptId ? eq(prompts.id, filter.promptId) : undefined,
      ),
    )
    .orderBy(asc(prompts.sortOrder), asc(prompts.id))

  if (!promptRows.length) return []

  const resultRows = await db
    .select(resultColumns)
    .from(results)
    .innerJoin(models, and(eq(models.id, results.modelId), eq(models.status, 'active')))
    .leftJoin(user, eq(user.id, results.userId))
    .where(
      and(
        eq(results.platformStatus, 'approved'),
        inArray(
          results.promptId,
          promptRows.map((p) => p.id),
        ),
      ),
    )
    .orderBy(desc(results.createdAt), desc(results.id))

  const byPrompt = resultsByPrompt(resultRows)
  return promptRows.map((p) => ({
    ...p,
    status: p.status as PlatformStatus,
    ownerName: p.ownerName ?? '平台',
    results: byPrompt.get(p.id) ?? [],
  }))
}

export async function getPlatformCategoryCounts() {
  const rows = await db
    .select({ category: prompts.category, count: sql<number>`count(*)::int` })
    .from(prompts)
    .where(eq(prompts.platformStatus, 'approved'))
    .groupBy(prompts.category)
  const order = new Map<string, number>(CATEGORIES.map((c, i) => [c, i]))
  rows.sort((a, b) => {
    const ai = order.get(a.category) ?? Number.MAX_SAFE_INTEGER
    const bi = order.get(b.category) ?? Number.MAX_SAFE_INTEGER
    return ai - bi || a.category.localeCompare(b.category, 'zh-CN')
  })
  return Object.fromEntries(rows.map((r) => [r.category, r.count])) as Record<string, number>
}

export async function getPlatformResultCount() {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(results)
    .innerJoin(models, and(eq(models.id, results.modelId), eq(models.status, 'active')))
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .where(and(eq(results.platformStatus, 'approved'), eq(prompts.platformStatus, 'approved')))
  return row?.count ?? 0
}

/** The signed-in user's own prompts and submissions, including unlisted runs. */
export async function getPersonalBoard(userId: string): Promise<BoardPrompt[]> {
  const promptRows = await db
    .select({
      id: prompts.id,
      title: prompts.title,
      summary: prompts.summary,
      body: prompts.body,
      category: prompts.category,
      timeLimitSec: prompts.timeLimitSec,
      status: prompts.platformStatus,
    })
    .from(prompts)
    .where(eq(prompts.ownerId, userId))
    .orderBy(desc(prompts.createdAt))
  if (!promptRows.length) return []
  const resultRows = await db
    .select(resultColumns)
    .from(results)
    .innerJoin(models, eq(models.id, results.modelId))
    .leftJoin(user, eq(user.id, results.userId))
    .where(
      and(
        eq(results.userId, userId),
        inArray(
          results.promptId,
          promptRows.map((p) => p.id),
        ),
      ),
    )
    .orderBy(desc(results.createdAt), desc(results.id))
  const byPrompt = resultsByPrompt(resultRows)
  return promptRows.map((p) => ({
    ...p,
    status: p.status as PlatformStatus,
    ownerName: '我',
    results: byPrompt.get(p.id) ?? [],
  }))
}

/** Prompts the user can submit results for: platform prompts and their own. */
export async function getSubmitPrompts(userId: string, includeBody = false) {
  const rows = await db
    .select({
      id: prompts.id,
      title: prompts.title,
      ...(includeBody && { body: prompts.body }),
      category: prompts.category,
      timeLimitSec: prompts.timeLimitSec,
      status: prompts.platformStatus,
    })
    .from(prompts)
    .where(or(eq(prompts.platformStatus, 'approved'), eq(prompts.ownerId, userId)))
    .orderBy(
      asc(prompts.sortOrder),
      sql`case when ${prompts.platformStatus} = 'approved' then ${prompts.id} end`,
      desc(prompts.createdAt),
    )
  return rows.map(({ status, ...p }) => ({ ...p, listed: status === 'approved' }))
}

export type SubmitPrompt = Awaited<ReturnType<typeof getSubmitPrompts>>[number]

export type AgentPrompt = {
  id: number
  title: string
  summary: string
  category: string
  timeLimitSec: number
  listed: boolean
}

/** Prompts available in the agent quick-run picker: listed platform prompts plus the signed-in user's own. */
export async function getAgentPrompts(userId?: string | null): Promise<AgentPrompt[]> {
  const rows = await db
    .select({
      id: prompts.id,
      title: prompts.title,
      summary: prompts.summary,
      category: prompts.category,
      timeLimitSec: prompts.timeLimitSec,
      status: prompts.platformStatus,
    })
    .from(prompts)
    .where(
      userId
        ? or(eq(prompts.platformStatus, 'approved'), eq(prompts.ownerId, userId))
        : eq(prompts.platformStatus, 'approved'),
    )
    .orderBy(
      asc(prompts.sortOrder),
      sql`case when ${prompts.platformStatus} = 'approved' then ${prompts.id} end`,
      desc(prompts.createdAt),
    )
  return rows.map(({ status, ...p }) => ({ ...p, listed: status === 'approved' }))
}

export async function getModelStats() {
  const rows = await db
    .select({
      modelId: results.modelId,
      count: sql<number>`count(*)::int`,
      // Imported results without a recorded run time store 0; leave them out of the average.
      avgSec: sql<number>`coalesce(round(avg(nullif(${results.durationSec}, 0))), 0)::int`,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .where(and(eq(results.platformStatus, 'approved'), eq(prompts.platformStatus, 'approved')))
    .groupBy(results.modelId)
  return new Map(rows.map((r) => [r.modelId, r]))
}

export async function getModelsWithMeta() {
  return db
    .select()
    .from(models)
    .orderBy(...modelOrder)
}

export async function getMyResults(userId: string) {
  const rows = await db
    .select({
      id: results.id,
      promptId: results.promptId,
      promptTitle: prompts.title,
      promptStatus: prompts.platformStatus,
      timeLimitSec: prompts.timeLimitSec,
      modelId: results.modelId,
      modelName: models.name,
      durationSec: results.durationSec,
      effort: results.effort,
      agent: results.agent,
      provider: results.provider,
      status: results.platformStatus,
      createdAt: results.createdAt,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .leftJoin(models, eq(models.id, results.modelId))
    .where(eq(results.userId, userId))
    .orderBy(desc(results.createdAt))
    .limit(200)
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
}

export async function getMyReviews(userId: string) {
  const rows = await db
    .select()
    .from(reviews)
    .where(eq(reviews.userId, userId))
    .orderBy(desc(reviews.createdAt))
    .limit(100)
  return describeReviews(rows)
}

export type ReviewListItem = {
  id: number
  kind: string
  targetId: number
  status: string
  aiVerdict: string | null
  aiConfidence: number | null
  aiSummary: string
  /** True when an admin (not Harness) made the final approve/reject call. */
  humanDecision: boolean
  reviewNote: string
  createdAt: string
  updatedAt: string
  submitter: string
  title: string
  subtitle: string
}

/** Attach a human-readable title for each review target. */
export async function describeReviews(
  rows: (typeof reviews.$inferSelect)[],
): Promise<ReviewListItem[]> {
  if (!rows.length) return []
  const ids = (kind: string) => rows.filter((r) => r.kind === kind).map((r) => r.targetId)
  const promptIds = ids('prompt')
  const resultIds = ids('result')
  const modelReqIds = ids('model')
  const userIds = [...new Set(rows.map((r) => r.userId))]

  const [promptRows, resultRows, reqRows, userRows] = await Promise.all([
    promptIds.length
      ? db
          .select({ id: prompts.id, title: prompts.title, category: prompts.category })
          .from(prompts)
          .where(inArray(prompts.id, promptIds))
      : [],
    resultIds.length
      ? db
          .select({
            id: results.id,
            promptTitle: prompts.title,
            modelName: models.name,
            modelId: results.modelId,
            durationSec: results.durationSec,
          })
          .from(results)
          .leftJoin(prompts, eq(prompts.id, results.promptId))
          .leftJoin(models, eq(models.id, results.modelId))
          .where(inArray(results.id, resultIds))
      : [],
    modelReqIds.length
      ? db
          .select({ id: modelRequests.id, name: modelRequests.name, vendor: modelRequests.vendor })
          .from(modelRequests)
          .where(inArray(modelRequests.id, modelReqIds))
      : [],
    db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, userIds)),
  ])

  const pMap = new Map(promptRows.map((p) => [p.id, p]))
  const rMap = new Map(resultRows.map((r) => [r.id, r]))
  const mMap = new Map(reqRows.map((m) => [m.id, m]))
  const uMap = new Map(userRows.map((u) => [u.id, u.name]))

  return rows.map((r) => {
    let title = '（已删除）'
    let subtitle = ''
    if (r.kind === 'prompt') {
      const p = pMap.get(r.targetId)
      if (p) {
        title = p.title
        subtitle = p.category
      }
    } else if (r.kind === 'result') {
      const res = rMap.get(r.targetId)
      if (res) {
        title = res.promptTitle ?? '（提示词已删除）'
        subtitle = res.modelName ?? res.modelId
      }
    } else if (r.kind === 'model') {
      const m = mMap.get(r.targetId)
      if (m) {
        title = m.name
        subtitle = m.vendor
      }
    }
    return {
      id: r.id,
      kind: r.kind,
      targetId: r.targetId,
      status: r.status,
      aiVerdict: r.aiVerdict,
      aiConfidence: r.aiConfidence,
      aiSummary: r.aiSummary,
      humanDecision:
        Boolean(r.decidedBy) &&
        r.decidedBy !== 'harness' &&
        (r.status === 'approved' || r.status === 'rejected'),
      reviewNote: r.reviewNote ?? '',
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      submitter: uMap.get(r.userId) ?? '未知用户',
      title,
      subtitle,
    }
  })
}
