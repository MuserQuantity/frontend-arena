import type { BoardPrompt } from '@/lib/data'
import { TaskRow } from './task-row'

type Props = {
  prompts: BoardPrompt[]
  /** show personal status pills on prompts and result cards */
  personal?: boolean
  promptActions?: Record<number, React.ReactNode>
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
