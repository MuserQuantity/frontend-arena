import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { prompts, results, user } from '@/lib/db/schema'
import { createPlatformPrompt } from '@/app/actions/admin'
import { getHarnessSettings } from '@/lib/harness/settings'
import { requireAdminPage } from '@/lib/session'
import { PlatformPromptTable } from '@/components/admin/platform-prompt-table'
import { PromptDialog } from '@/components/workspace/prompt-dialog'

export default async function AdminPromptsPage() {
  await requireAdminPage()
  const [rows, settings] = await Promise.all([
    db
      .select({
        id: prompts.id,
        title: prompts.title,
        category: prompts.category,
        timeLimitSec: prompts.timeLimitSec,
        sortOrder: prompts.sortOrder,
        ownerName: user.name,
        resultCount: db.$count(results, and(eq(results.promptId, prompts.id), eq(results.platformStatus, 'approved'))),
      })
      .from(prompts)
      .leftJoin(user, eq(user.id, prompts.ownerId))
      .where(eq(prompts.platformStatus, 'approved'))
      .orderBy(asc(prompts.sortOrder), asc(prompts.id)),
    getHarnessSettings(),
  ])

  return (
    <div className="flex flex-col gap-5 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">已上架的平台提示词</h2>
          <p className="text-[13px] text-text-muted">
            拖动左侧手柄调整首页顺序，松开后自动保存。下架后提示词回到提交者的个人空间。
          </p>
        </div>
        <PromptDialog
          mode="platform"
          action={createPlatformPrompt}
          defaultTimeLimitSec={settings.defaultTimeLimitSec}
          maxTimeLimitSec={settings.maxTimeLimitSec}
        />
      </div>
      <PlatformPromptTable rows={rows} maxTimeLimitSec={settings.maxTimeLimitSec} />
    </div>
  )
}
