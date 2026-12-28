import { desc, eq, sql } from 'drizzle-orm'
import { ShieldCheck, ShieldOff } from 'lucide-react'
import { db } from '@/lib/db'
import { prompts, results, user } from '@/lib/db/schema'
import { setUserRole } from '@/app/actions/admin'
import { formatDate } from '@/lib/format'
import { requireAdminPage } from '@/lib/session'
import { ConfirmAction } from '@/components/action-button'
import { StatusPill } from '@/components/ledger'
import { getServerI18n } from '@/lib/i18n/server'

export default async function AdminUsersPage() {
  const [viewer, { t, locale }] = await Promise.all([requireAdminPage(), getServerI18n()])
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      promptCount: db.$count(prompts, eq(prompts.ownerId, user.id)),
      resultCount: db.$count(results, eq(results.userId, user.id)),
    })
    .from(user)
    .orderBy(desc(sql`${user.role} = 'admin'`), desc(user.createdAt))
    .limit(500)

  return (
    <div className="flex flex-col gap-5 pt-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">{t('用户与管理员')}</h2>
        <p className="text-[13px] text-text-muted">
          {t('管理员可以处理审核队列、管理模型与平台提示词、调整 AI 审核设置。不能修改自己的角色。')}
        </p>
      </div>
      <div className="panel scroll-slim overflow-x-auto">
        <table className="data-table min-w-[760px]">
          <thead>
            <tr>
              {[t('用户'), t('角色'), t('提示词'), t('结果'), t('注册时间')].map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
              <th scope="col">
                <span className="sr-only">{t('操作')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => {
              const isAdmin = u.role === 'admin'
              const isSelf = u.id === viewer.id
              return (
                <tr key={u.id}>
                  <td>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-[14px] font-medium text-text">
                        {u.name}
                        {isSelf && <span className="ml-1 text-[12px] font-normal text-text-dim">{locale === 'en' ? ' (me)' : '（我）'}</span>}
                      </span>
                      <span className="text-[12px] text-text-dim">{u.email}</span>
                    </span>
                  </td>
                  <td>
                    <StatusPill tone={isAdmin ? 'success' : 'neutral'}>{isAdmin ? t('管理员') : t('用户')}</StatusPill>
                  </td>
                  <td className="tnum font-mono">{u.promptCount}</td>
                  <td className="tnum font-mono">{u.resultCount}</td>
                  <td className="tnum font-mono text-[12px] text-text-dim">{formatDate(u.createdAt, locale)}</td>
                  <td className="text-right">
                    {!isSelf &&
                      (isAdmin ? (
                        <ConfirmAction
                          action={setUserRole.bind(null, u.id, 'user')}
                          title={t('取消 {name} 的管理员权限？', { name: u.name })}
                          description={t('对方将立即失去管理后台的访问权限。')}
                          confirmLabel={t('取消管理员')}
                          variant="ghost"
                        >
                          <ShieldOff />
                          {t('取消管理员')}
                        </ConfirmAction>
                      ) : (
                        <ConfirmAction
                          action={setUserRole.bind(null, u.id, 'admin')}
                          title={t('将 {name} 设为管理员？', { name: u.name })}
                          description={t('管理员可以审核内容、管理模型与提示词、修改 AI 审核设置，并设定其他管理员。')}
                          confirmLabel={t('设为管理员')}
                          variant="outline"
                          destructive={false}
                        >
                          <ShieldCheck />
                          {t('设为管理员')}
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
