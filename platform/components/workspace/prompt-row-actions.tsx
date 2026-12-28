'use client'

import { Send, Trash2 } from 'lucide-react'
import { deletePrompt, requestPromptListing, savePrompt } from '@/app/actions/workspace'
import { EDITABLE_PROMPT_STATUSES, type PlatformStatus } from '@/lib/constants'
import { ActionButton, ConfirmAction } from '@/components/action-button'
import { PromptDialog, type PromptInitial } from './prompt-dialog'
import { useI18n } from '@/components/i18n/provider'

export function PromptRowActions({
  prompt,
  status,
}: {
  prompt: PromptInitial
  status: PlatformStatus
}) {
  const { t } = useI18n()
  const editable = EDITABLE_PROMPT_STATUSES.includes(status)
  return (
    <>
      {editable && (
        <PromptDialog initial={prompt} action={savePrompt} />
      )}
      {editable && (
        <ActionButton action={() => requestPromptListing(prompt.id)}>
          <Send />
          {status === 'none' ? t('申请上架') : t('重新申请上架')}
        </ActionButton>
      )}
      {status !== 'approved' && (
        <ConfirmAction
          action={() => deletePrompt(prompt.id)}
          title={t('删除这条提示词？')}
          description={t('提示词及你为它提交的所有结果都会被删除，审核中的申请会被撤回。此操作无法撤销。')}
          confirmLabel={t('删除')}
          variant="ghost"
        >
          <Trash2 />
          <span className="sr-only sm:not-sr-only">{t('删除')}</span>
        </ConfirmAction>
      )}
    </>
  )
}
