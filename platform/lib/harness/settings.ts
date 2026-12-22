import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { settings } from '@/lib/db/schema'

export const harnessSettingsSchema = z.object({
  enabled: z.boolean(),
  model: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+\/[a-zA-Z0-9._-]+$/, '模型 ID 需为 provider/model 格式'),
  approveThreshold: z.number().min(0.5).max(1),
  rejectThreshold: z.number().min(0.5).max(1),
  rubric: z.string().max(4000),
  defaultTimeLimitSec: z.number().int().min(60).max(4 * 3600),
  maxTimeLimitSec: z.number().int().min(60).max(4 * 3600),
})

export type HarnessSettings = z.infer<typeof harnessSettingsSchema>

export const DEFAULT_HARNESS_SETTINGS: HarnessSettings = {
  enabled: true,
  model: 'deepseek/deepseek-v4.1-flash-1214',
  approveThreshold: 0.85,
  rejectThreshold: 0.85,
  rubric: '',
  defaultTimeLimitSec: 3600,
  maxTimeLimitSec: 5400,
}

export async function getHarnessSettings(): Promise<HarnessSettings> {
  const [row] = await db.select().from(settings).where(eq(settings.key, 'harness')).limit(1)
  const parsed = harnessSettingsSchema.safeParse({
    ...DEFAULT_HARNESS_SETTINGS,
    ...((row?.value as object | undefined) ?? {}),
  })
  return parsed.success ? parsed.data : DEFAULT_HARNESS_SETTINGS
}

export async function saveHarnessSettings(value: HarnessSettings) {
  await db
    .insert(settings)
    .values({ key: 'harness', value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } })
}
