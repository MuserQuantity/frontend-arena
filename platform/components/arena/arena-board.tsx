'use client'

import { useCallback, useState } from 'react'
import type { BoardModel, BoardPrompt } from '@/lib/data'
import { TaskRow } from './task-row'
import { PreviewModal, type PreviewTarget } from './preview-modal'

type Props = {
  prompts: BoardPrompt[]
  models: BoardModel[]
  /** show personal status pills on prompts and result cards */
  personal?: boolean
  promptActions?: Record<number, React.ReactNode>
}

export function ArenaBoard({ prompts, models, personal = false, promptActions }: Props) {
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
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
            actions={promptActions?.[p.id]}
            onOpenPreview={(modelId) => setPreview({ promptIndex: i, modelId })}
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
    </>
  )
}
