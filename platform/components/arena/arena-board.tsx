import { BOARD_BATCH_SIZE } from '@/lib/constants'
import type { BoardPrompt, BoardResults, ListedPrompt } from '@/lib/data'
import { DeferredRows, TaskRow } from './task-row'

type Props = {
  prompts: BoardPrompt[]
  /** show personal status pills on prompts and result cards */
  personal?: boolean
  promptActions?: Record<string, React.ReactNode>
}

export function ArenaBoard({ prompts, personal = false, promptActions }: Props) {
  return (
    <div>
      {prompts.map((p, i) => (
        <TaskRow key={p.id} prompt={p} index={i} personal={personal} actions={promptActions?.[p.id]} />
      ))}
    </div>
  )
}

export function PlatformBoard({ prompts, initialResults }: { prompts: ListedPrompt[]; initialResults: BoardResults }) {
  const first = prompts.slice(0, BOARD_BATCH_SIZE).map((p) => ({ ...p, results: initialResults[p.id] ?? [] }))
  const later = []
  for (let i = BOARD_BATCH_SIZE; i < prompts.length; i += BOARD_BATCH_SIZE) {
    const group = prompts.slice(i, i + BOARD_BATCH_SIZE)
    later.push(<DeferredRows key={group[0].id} prompts={group} offset={i} />)
  }
  return (
    <>
      <ArenaBoard prompts={first} />
      {later}
    </>
  )
}
