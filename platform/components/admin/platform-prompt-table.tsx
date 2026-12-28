'use client'

import { useOptimistic, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { EyeOff, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { movePlatformPrompt, setPromptListing } from '@/app/actions/admin'
import { ConfirmAction } from '@/components/action-button'
import { PromptMetaDialog } from '@/components/admin/prompt-meta-dialog'
import { cn } from '@/lib/utils'
import { useI18n } from '@/components/i18n/provider'

type PromptRow = {
  id: number
  title: string
  category: string
  sortOrder: number
  ownerName: string
  hasPersonalSpace: boolean
  resultCount: number
}


export function PlatformPromptTable({ rows }: { rows: PromptRow[] }) {
  const { t, tv } = useI18n()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [items, setItems] = useOptimistic(rows)
  const instructions = t('按空格键开始排序，用上下方向键移动，再按空格键保存，按 Esc 取消。')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function drop({ active, over }: DragEndEvent) {
    if (pending || !over || active.id === over.id) return
    const ids = rows.map((row) => row.id)
    const from = ids.indexOf(Number(active.id))
    const to = ids.indexOf(Number(over.id))
    if (from < 0 || to < 0) return

    startTransition(async () => {
      setItems(arrayMove(rows, from, to).map((row, i) => ({ ...row, sortOrder: (i + 1) * 10 })))
      try {
        const result = await movePlatformPrompt(ids, from, to)
        if (result.ok) {
          toast.success(result.message)
          return
        }
        toast.error(result.error)
      } catch {
        toast.error(t('未能确认排序已保存，请检查网络后重试'))
      }
      router.refresh()
    })
  }

  if (!rows.length) return <p className="panel px-5 py-6 text-[13px] text-text-dim">{t('暂无已上架的提示词')}</p>

  return (
    <DndContext
      id="platform-prompts"
      sensors={sensors}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      collisionDetection={closestCenter}
      onDragEnd={drop}
      accessibility={{
        screenReaderInstructions: { draggable: instructions },
        announcements: {
          onDragStart: ({ active }) => t('已选中第 {number} 条提示词', { number: rows.findIndex((row) => row.id === active.id) + 1 }),
          onDragOver: ({ over }) => (over ? t('移至第 {number} 位', { number: rows.findIndex((row) => row.id === over.id) + 1 }) : undefined),
          onDragEnd: () => t('已放下提示词'),
          onDragCancel: () => t('已取消排序'),
        },
      }}
    >
      <div className="panel overflow-hidden">
        <table aria-label={t('平台提示词')} aria-busy={pending} className="data-table table-fixed">
          <thead>
            <tr>
              <th scope="col" className="w-18 sm:w-24">
                {t('排序')}
              </th>
              <th scope="col">{t('提示词')}</th>
              <th scope="col" className="hidden w-34 lg:table-cell">
                {t('分类')}
              </th>
              <th scope="col" className="hidden w-28 lg:table-cell">
                {t('提交者')}
              </th>
              <th scope="col" className="hidden w-16 lg:table-cell">
                {t('结果')}
              </th>
              <th scope="col" className="w-24 text-right sm:w-46">
                {pending ? <span role="status">{t('保存中…')}</span> : <span className="sr-only">{t('操作')}</span>}
              </th>
            </tr>
          </thead>
          <SortableContext items={items} strategy={verticalListSortingStrategy} disabled={pending || items.length < 2}>
            <tbody>
              {items.map((row) => (
                <SortablePrompt key={row.id} prompt={row} pending={pending} instructions={instructions} />
              ))}
            </tbody>
          </SortableContext>
        </table>
      </div>
    </DndContext>
  )
}

function SortablePrompt({ prompt, pending, instructions }: { prompt: PromptRow; pending: boolean; instructions: string }) {
  const { t, tv } = useI18n()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: prompt.id,
    attributes: { roleDescription: t('排序手柄') },
  })
  return (
    <tr
      ref={setNodeRef}
      style={{ transform: transform ? `translateY(${transform.y}px)` : undefined, transition }}
      className={cn(
        'text-text-muted',
        isDragging && 'relative z-10 rounded-xl bg-panel shadow-lift outline-2 -outline-offset-2 outline-brand hover:bg-panel',
      )}
    >
      <td className="py-2 pr-0 max-sm:pl-3">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={t('拖动排序：{title}', { title: prompt.title })}
          title={instructions}
          className={cn(
            '-ml-2 inline-flex h-10 min-w-12 touch-none items-center gap-1 rounded-lg px-2 font-mono text-xs text-text-dim transition-colors select-none sm:gap-2',
            'cursor-grab hover:bg-surface-strong hover:text-text active:cursor-grabbing aria-disabled:cursor-default',
            isDragging && 'text-brand',
          )}
        >
          <GripVertical className="size-4" />
          {prompt.sortOrder}
        </button>
      </td>
      <td className="max-sm:px-2">
        <span title={prompt.title} className="line-clamp-2 text-[14px] font-medium break-words text-text">
          {prompt.title}
        </span>
        <span className="mt-1 flex flex-wrap gap-x-2 text-[12px] text-text-dim lg:hidden">
          <span>{tv(prompt.category)}</span>
          <span className="truncate">{prompt.ownerName}</span>
          <span>{t('{count} 份结果', { count: prompt.resultCount })}</span>
        </span>
      </td>
      <td className="hidden whitespace-nowrap lg:table-cell">{tv(prompt.category)}</td>
      <td className="hidden truncate lg:table-cell" title={prompt.ownerName}>{prompt.ownerName}</td>
      <td className="tnum hidden font-mono text-text lg:table-cell">{prompt.resultCount}</td>
      <td className="max-sm:pr-2 max-sm:pl-0">
        <div inert={pending} className="flex justify-end sm:gap-1">
          <PromptMetaDialog prompt={prompt} />
          <ConfirmAction
            action={setPromptListing.bind(null, prompt.id, false)}
            title={t('下架「{title}」？', { title: prompt.title })}
            description={
              prompt.hasPersonalSpace
                ? t('提示词和结果将停止公开展示。提示词仍保留在「{owner}」的个人空间。在提交者编辑或重新送审前，可从「已下架」中恢复。', { owner: prompt.ownerName })
                : t('这条提示词没有关联的个人账号。下架后提示词和结果将停止公开展示，不会被删除。管理员可在「已下架」中重新上架。')
            }
            confirmLabel={t('下架')}
            variant="ghost"
            className="max-sm:size-10 max-sm:px-0"
          >
            <EyeOff />
            <span className="max-sm:sr-only">{t('下架')}</span>
          </ConfirmAction>
        </div>
      </td>
    </tr>
  )
}
