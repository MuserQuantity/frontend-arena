import { desc, sql } from 'drizzle-orm'
import { ShieldCheck, ShieldOff } from 'lucide-react'
import { db } from '@/lib/db'
import { prompts, results, user } from '@/lib/db/schema'
import { setUserRole } from '@/app/actions/admin'
import { formatDate } from '@/lib/format'
import { requireAdminPage } from '@/lib/session'
import { ConfirmAction } from '@/components/action-button'
import { StatusPill } from '@/components/ledger'

export default async function AdminUsersPage() {
  const viewer = await requireAdminPage()
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      promptCount: sql<number>`(select count(*)::int from ${prompts} where ${prompts.ownerId} = ${user.id})`,
      resultCount: sql<number>`(select count(*)::int from ${results} where ${results.userId} = ${user.id})`,
    })
    .from(user)
    .orderBy(desc(sql`${user.role} = 'admin'`), desc(user.createdAt))
    .limit(500)

  return (
    <div className="flex flex-col gap-4 pt-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-[16px] font-semibold text-text">用户与管理员</h2>
        <p className="text-[13px] text-text-muted">
          管理员可以处理审核队列、管理模型与平台提示词、调整 AI 审核设置。不能修改自己的角色。
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border">
              {['用户', '角色', '提示词', '结果', '注册时间', ''].map((h, i) => (
                <th key={i} scope="col" className="eyebrow py-3 pr-4 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => {
              const isAdmin = u.role === 'admin'
              const isSelf = u.id === viewer.id
              return (
                <tr key={u.id} className="border-b border-border">
                  <td className="py-3 pr-4">
                    <span className="flex flex-col">
                      <span className="text-[13.5px] font-medium text-text">
                        {u.name}
                        {isSelf && <span className="ml-2 font-mono text-[11px] font-normal text-text-dim">（我）</span>}
                      </span>
                      <span className="font-mono text-[11px] text-text-dim">{u.email}</span>
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <StatusPill tone={isAdmin ? 'pending' : 'neutral'}>{isAdmin ? '管理员' : '用户'}</StatusPill>
                  </td>
                  <td className="tnum py-3 pr-4 font-mono text-[13px] text-text">{u.promptCount}</td>
                  <td className="tnum py-3 pr-4 font-mono text-[13px] text-text">{u.resultCount}</td>
                  <td className="tnum py-3 pr-4 font-mono text-[12px] text-text-dim">{formatDate(u.createdAt)}</td>
                  <td className="py-3 text-right">
                    {!isSelf &&
                      (isAdmin ? (
                        <ConfirmAction
                          action={setUserRole.bind(null, u.id, 'user')}
                          title={`取消 ${u.name} 的管理员权限？`}
                          description="对方将立即失去管理后台的访问权限。"
                          confirmLabel="取消管理员"
                          variant="ghost"
                        >
                          <ShieldOff />
                          取消管理员
                        </ConfirmAction>
                      ) : (
                        <ConfirmAction
                          action={setUserRole.bind(null, u.id, 'admin')}
                          title={`将 ${u.name} 设为管理员？`}
                          description="管理员可以审核内容、管理模型与提示词、修改 AI 审核设置，并设定其他管理员。"
                          confirmLabel="设为管理员"
                          variant="outline"
                          destructive={false}
                        >
                          <ShieldCheck />
                          设为管理员
                        </ConfirmAction>
                      ))}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
