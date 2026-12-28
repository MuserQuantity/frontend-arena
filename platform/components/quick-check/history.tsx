'use client'

import { useEffect, useState } from 'react'
import { History, RotateCcw, Trash2 } from 'lucide-react'
import { LedgerButton } from '@/components/form-bits'
import { EffortBadge } from '@/components/ledger'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EFFORTS } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { isPaperId, MODES, modeOf } from '@/lib/quick-check/questions'
import type { Attempt, Setup } from '@/lib/quick-check/score'
import { useI18n } from '@/components/i18n/provider'

const STORAGE_KEY = 'arena:quick-check:v1'
const LIMIT = 30

function isAttempt(item: Attempt) {
  return item && isPaperId(item.paperId) && EFFORTS.includes(item.effort) &&
    [item.model, item.provider, item.agent].every((field) => typeof field === 'string' && field.length <= 80) &&
    Number.isInteger(item.score) && item.score >= 0 && item.score <= MODES[modeOf(item.paperId)].count &&
    Number.isSafeInteger(item.time) && item.time > 0 && item.time < 8.64e15
}

export function useCheckHistory() {
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [temporary, setTemporary] = useState(false)

  useEffect(() => {
    function load(event?: StorageEvent) {
      if (event?.key && event.key !== STORAGE_KEY) return
      try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
        setAttempts(Array.isArray(data) ? data.filter(isAttempt).slice(0, LIMIT) : [])
      } catch {
        setTemporary(true)
      }
    }
    load()
    window.addEventListener('storage', load)
    return () => window.removeEventListener('storage', load)
  }, [])

  function save(rows: Attempt[]) {
    const next = rows.slice(0, LIMIT)
    setAttempts(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setTemporary(false)
    } catch {
      setTemporary(true)
    }
  }

  return { attempts, temporary, save }
}

export function SetupLabel({ setup }: { setup: Setup }) {
  const { t } = useI18n()
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 text-sm font-medium">
        <span className="truncate" title={setup.model}>{setup.model || t('未填写模型')}</span>
        <EffortBadge effort={setup.effort} />
      </p>
      {(setup.provider || setup.agent) && (
        <p className="mt-1 text-xs wrap-anywhere text-text-dim">{[setup.provider, setup.agent].filter(Boolean).join(' · ')}</p>
      )}
    </div>
  )
}

export function CheckHistory({
  attempts,
  temporary,
  onReplay,
  onClear,
}: {
  attempts: Attempt[]
  temporary: boolean
  onReplay: (attempt: Attempt) => boolean
  onClear: () => void
}) {
  const { t, tv, locale } = useI18n()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <LedgerButton onClick={() => setOpen(true)} className="h-9 px-4">
        <History /> {t('测试记录')}
        {attempts.length > 0 && <span className="font-mono text-xs text-text-dim">{attempts.length}</span>}
      </LedgerButton>
      <Dialog open={open} onOpenChange={(next) => { setOpen(next); setConfirming(false) }}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader icon={History}>
            <DialogTitle>{t('测试记录')}</DialogTitle>
            <DialogDescription>
              {temporary ? t('本地存储不可用，本次记录仅在当前页面保留。') : t('当前浏览器保留最近 {limit} 次成绩和配置，不保存回答原文。', { limit: LIMIT })}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-0 py-1">
            {!attempts.length && <p className="py-10 text-center text-sm text-text-dim">{t('还没有记录，完成一次测试后会显示在这里。')}</p>}
            {attempts.map((row) => {
              const mode = MODES[modeOf(row.paperId)]
              return (
                <div key={row.time} className="flex items-center gap-3 border-b border-border py-4 last:border-0">
                  <div className="min-w-0 flex-1">
                    <SetupLabel setup={row} />
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-text-dim">
                      <span>{formatDate(new Date(row.time), locale)}</span>
                      {tv(mode.label)}
                      <span className="font-mono">{row.paperId}</span>
                    </p>
                  </div>
                  <span className="font-mono text-base font-medium">{row.score}<span className="text-xs text-text-dim">/{mode.count}</span></span>
                  <LedgerButton onClick={() => { if (onReplay(row)) setOpen(false) }} title={t('载入同一份试卷和配置')}>
                    <RotateCcw /> {t('复测')}
                  </LedgerButton>
                </div>
              )
            })}
          </DialogBody>
          {attempts.length > 0 && (
            <DialogFooter>
              {confirming ? (
                <>
                  <LedgerButton onClick={() => setConfirming(false)}>{t('取消')}</LedgerButton>
                  <LedgerButton variant="danger" onClick={() => { onClear(); setConfirming(false) }}>{t('确认清空全部记录')}</LedgerButton>
                </>
              ) : (
                <LedgerButton variant="ghost" onClick={() => setConfirming(true)}><Trash2 /> {t('清空记录')}</LedgerButton>
              )}
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
