'use client'

import useSWR from 'swr'
import { LedgerButton } from '@/components/form-bits'
import { useI18n } from '@/components/i18n/provider'

export function useBoardData<T>(url: string | null) {
  return useSWR<T, Error>(
    url,
    async (path: string) => {
      const response = await fetch(path)
      if (!response.ok) throw new Error(String(response.status))
      return response.json()
    },
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )
}

/** Personal previews already have the body. Public pages request it only on disclosure. */
export function PromptText({
  id,
  initialBody,
  className,
  children,
}: {
  id: string
  initialBody?: string | null
  className?: string
  children?: (body: string) => React.ReactNode
}) {
  const { t } = useI18n()
  const { data, error, mutate } = useBoardData<{ body: string }>(initialBody == null ? `/prompt/${id}` : null)
  if (error) {
    return (
      <p role="alert" className="text-[13px] text-text-muted">
        {error.message === '404' ? t('提示词已下架或不存在。') : t('提示词暂时无法加载。')}
        <LedgerButton variant="ghost" onClick={() => void mutate()}>{t('重试')}</LedgerButton>
      </p>
    )
  }
  const body = initialBody ?? data?.body
  if (body == null) return <p role="status" className="text-[13px] text-text-muted">{t('正在加载提示词…')}</p>
  return (
    <>
      <pre className={className}>{body}</pre>
      {children?.(body)}
    </>
  )
}
