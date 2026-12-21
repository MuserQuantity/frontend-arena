'use client'

import { useCallback, useState } from 'react'
import type { BoardModel, BoardPrompt } from '@/lib/data'
import { TaskRow } from './task-row'
import { PreviewModal, type PreviewTarget } from './preview-modal'
import { ResultDialog, type ResultDialogTarget } from '@/components/workspace/result-dialog'

type Props = {
  prompts: BoardPrompt[]
  models: BoardModel[]
  /** show personal status pills on prompts and result cards */
  personal?: boolean
  /** empty cells become "submit a result" buttons */
  canSubmit?: boolean
  defaultSubmitToPlatform?: boolean
  promptActions?: Record<number, React.ReactNode>
}

export function ArenaBoard({
  prompts,
  models,
  personal = false,
  canSubmit = false,
  defaultSubmitToPlatform = false,
  promptActions,
}: Props) {
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const [submitTarget, setSubmitTarget] = useState<ResultDialogTarget | null>(null)
  const closePreview = useCallback(() => setPreview(null), [])

  return (
    <>
      <div>
        {prompts.map((p, i) => (
          <TaskRow
            key={p.id}
            prompt={p}
            index={i}
            models={models}
            showPromptStatus={personal}
            showResultStatus={personal}
            canSubmit={canSubmit}
            actions={promptActions?.[p.id]}
            onOpenPreview={(modelId) => setPreview({ promptIndex: i, modelId })}
            onSubmit={(modelId) =>
              setSubmitTarget({
                promptId: p.id,
                promptTitle: p.title,
                timeLimitSec: p.timeLimitSec,
                listed: p.status === 'approved',
                modelId,
              })
            }
          />
        ))}
      </div>
      <PreviewModal
        target={preview}
        prompts={prompts}
        models={models}
        showStatus={personal}
        onClose={closePreview}
        onChange={setPreview}
      />
      <ResultDialog
        target={submitTarget}
        models={models}
        defaultSubmitToPlatform={defaultSubmitToPlatform}
        onOpenChange={(open) => !open && setSubmitTarget(null)}
      />
    </>
  )
}
