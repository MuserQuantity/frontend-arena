import type { Effort } from '@/lib/constants'
import type { Paper } from './questions'

export type Setup = { model: string; effort: Effort; provider: string; agent: string }
export type Attempt = Setup & { paperId: string; score: number; time: number }

export type Report = {
  score: number
  marks: { correct: boolean; given?: string }[]
  note: string
}

function display(value: unknown) {
  if (value === undefined) return undefined
  if (typeof value === 'object' && value !== null && !(Array.isArray(value) && value.every(Number.isFinite))) {
    return '类型不符'
  }
  const text = JSON.stringify(value)
  return text.length > 160 ? `${text.slice(0, 160)}…` : text
}

export function grade(paper: Paper, input: string): Report | { error: string } {
  const text = input.trim()
  if (!text) return { error: '请先粘贴模型的回答。' }
  if (text.length > 20000) return { error: '回答过长，请只粘贴包含答案的 JSON 对象。' }

  // Accept a single JSON object in a Markdown fence or with surrounding prose. Never run pasted code.
  const fenced = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/i)
  const json = fenced?.[1] ?? text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
  let answers: Record<string, unknown>
  try {
    // No answer contains whitespace, so a stray space or line break inside a string is not a mistake.
    answers = JSON.parse(json.replace(/\s+/g, ''))
  } catch {
    return { error: '没有识别到有效的 JSON 对象。请检查双引号、逗号和首尾的大括号是否完整。' }
  }
  if (answers.paper !== undefined && answers.paper !== paper.id) {
    return { error: `试卷编号不匹配。请粘贴 ${paper.id} 的回答，或打开原试卷链接。` }
  }
  const keys = paper.questions.map((q) => q.key)
  if (!keys.some((key) => Object.hasOwn(answers, key))) {
    return { error: '没有找到答案。请确认模型使用了 "Q1"、"Q2" 等大写题号。' }
  }
  const extra = Object.keys(answers).filter((key) => key !== 'paper' && !keys.includes(key))
  if (extra.some((key) => /^Q\d+$/.test(key))) {
    return { error: '回答中有本卷以外的题号，请确认测试模式和试卷编号。' }
  }

  const marks = paper.questions.map(({ key, answer }) => {
    const value = answers[key]
    const correct = Array.isArray(answer)
      ? Array.isArray(value) && answer.length === value.length && answer.every((n, i) => n === value[i])
      : answer === value
    return { correct, given: display(value) }
  })
  const notes = []
  if (!answers.paper) notes.push('回答未标注试卷编号，请核对题目。')
  if (json !== text || extra.length) notes.push('已忽略额外内容，格式偏差不扣分。')
  const missing = marks.filter((m) => m.given === undefined).length
  if (missing) notes.push(`${missing} 题未作答，按错误计。`)
  return { score: marks.filter((m) => m.correct).length, marks, note: notes.join('') }
}

/** History is newest first. Unlabelled runs may belong to completely different models. */
export function baseline(history: Attempt[], current: Attempt) {
  if (!current.model.trim()) return null
  const fields = ['model', 'provider', 'agent', 'effort'] as const
  const matches = history
    .filter((row) =>
      row.paperId.slice(0, 2) === current.paperId.slice(0, 2) &&
      fields.every((field) => row[field].trim().toLowerCase() === current[field].trim().toLowerCase()),
    )
    .slice(0, 5)
  if (!matches.length) return null
  return { count: matches.length, mean: matches.reduce((sum, row) => sum + row.score, 0) / matches.length }
}
