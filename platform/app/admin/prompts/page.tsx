import { and, asc, eq, sql } from 'drizzle-orm'
import { EyeOff } from 'lucide-react'
import { db } from '@/lib/db'
import { prompts, results, user } from '@/lib/db/schema'
import { createPlatformPrompt, setPromptListing } from '@/app/actions/admin'
import { formatLimit } from '@/lib/format'
import { getHarnessSettings } from '@/lib/harness/settings'
import { requireAdminPage } from '@/lib/session'
import { ConfirmAction } from '@/components/action-button'
import { PromptDialog } from '@/components/workspace/prompt-dialog'
import { PromptMetaDialog } from '@/components/admin/prompt-meta-dialog'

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
        resultCount: sql<number>`(select count(*)::int from ${results} where ${results.promptId} = ${prompts.id} and ${results.platformStatus} = 'approved')`,
      })
      .from(prompts)
      .leftJoin(user, eq(user.id, prompts.ownerId))
      .where(and(eq(prompts.platformStatus, 'approved')))
      .orderBy(asc(prompts.sortOrder), asc(prompts.id)),
    getHarnessSettings(),
  ])

  return (
    <div className="flex flex-col gap-4 pt-6">
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-[16px] font-semibold text-text">已上架的平台提示词</h2>
          <p className="text-[13px] text-text-muted">
            用户申请上架的提示词经审核后出现在这里；管理员也可以直接发布。下架后提示词回到提交者的个人空间。
          </p>
        </div>
        <PromptDialog
          mode="platform"
          action={createPlatformPrompt}
          defaultTimeLimitSec={settings.defaultTimeLimitSec}
          maxTimeLimitSec={4 * 3600}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border">
              {['排序', '提示词', '分类', '时限', '提供者', '结果', ''].map((h, i) => (
                <th key={i} scope="col" className="eyebrow py-3 pr-4 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-border">
                <td className="tnum py-3 pr-4 font-mono text-[12px] text-text-dim">{p.sortOrder}</td>
                <td className="max-w-[320px] py-3 pr-4">
                  <span className="block truncate text-[13.5px] font-medium text-text">{p.title}</span>
                </td>
                <td className="py-3 pr-4 text-[13px] text-text-muted">{p.category}</td>
                <td className="tnum py-3 pr-4 font-mono text-[12.5px] text-text">{formatLimit(p.timeLimitSec)}</td>
                <td className="py-3 pr-4 text-[13px] text-text-muted">{p.ownerName ?? '平台'}</td>
                <td className="tnum py-3 pr-4 font-mono text-[13px] text-text">{p.resultCount}</td>
                <td className="py-3">
                  <div className="flex items-center justify-end gap-1">
                    <PromptMetaDialog prompt={p} />
                    <ConfirmAction
                      action={setPromptListing.bind(null, p.id, false)}
                      title={`下架「${p.title}」？`}
                      description="提示词与它的结果将不再公开展示，提交者仍可在个人空间看到。可随时重新上架。"
                      confirmLabel="下架"
                      variant="ghost"
                    >
                      <EyeOff />
                      下架
                    </ConfirmAction>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
