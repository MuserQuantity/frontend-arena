import type { Effort } from '@/lib/constants'
import type { Paper } from './questions'

export type Setup = { model: string; effort: Effort; provider: string; agent: string }
export type Attempt = Setup & { paperId: string; score: number; time: number }

export const OUTCOMES = ['只给出正确数字', '写出了计算过程', '数字错误'] as const
type Outcome = (typeof OUTCOMES)[number]

export type Report = {
  score: number
  marks: { correct: boolean; given?: string; outcome?: Outcome; typeMismatch?: boolean }[]
  note: string
}
/** Input that cannot be graded, with the index of the question at fault when only one is. */
type Rejection = { error: string; at?: number }

const clip = (text: string) => (text.length > 160 ? `${text.slice(0, 160)}…` : text)

function display(value: unknown): { given?: string; typeMismatch?: boolean } {
  if (value === undefined) return {}
  if (typeof value === 'object' && value !== null && !(Array.isArray(value) && value.every(Number.isFinite))) {
    return { given: '类型不符', typeMismatch: true }
  }
  return { given: clip(JSON.stringify(value)) }
}

export function grade(paper: Paper, input: string): Report | Rejection {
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
    return { correct, ...display(value) }
  })
  const notes = []
  if (!answers.paper) notes.push('回答未标注试卷编号，请核对题目。')
  if (json !== text || extra.length) notes.push('已忽略额外内容，格式偏差不扣分。')
  const missing = marks.filter((m) => m.given === undefined).length
  if (missing) notes.push(`${missing} 题未作答，按错误计。`)
  return { score: marks.filter((m) => m.correct).length, marks, note: notes.join(' ') }
}

/** Every number in a text, with thousands separators removed. */
function numbers(text: string): string[] {
  return text.replace(/(\d)(?:[,， \u202f]|\{,\})(?=\d{3}(?!\d))/g, '$1').match(/\d+/g) ?? []
}

/** Grades one reply per question. Only a bare correct number passes: working in the reply means it was not thought out before. */
export function gradeSingles({ questions }: Paper, replies: string[]): Report | Rejection {
  const found = questions.map(({ body }, i) => {
    const asked = numbers(body)
    return numbers(replies[i] ?? '').filter((n) => !asked.includes(n))
  })
  // A slip while copying the replies must not count against the model.
  for (const [i, { answer }] of questions.entries()) {
    if (!found[i].length) return { at: i, error: `第 ${i + 1} 题没有找到答案，请粘贴模型的完整回复。` }
    if (found[i].includes(String(answer))) continue
    const source = questions.findIndex((other, j) =>
      j !== i && (found[i].includes(String(other.answer)) || (j < i && String(found[i]) === String(found[j]))))
    if (source >= 0) return { at: i, error: `第 ${i + 1} 题的回复像是第 ${source + 1} 题的，请检查是否粘贴错了。` }
  }
  const marks = questions.map(({ answer }, i) => {
    const right = found[i].includes(String(answer))
    // Every intermediate result has at least five digits.
    const working = found[i].some((n) => n.length > 4 && n !== String(answer))
    const outcome: Outcome = !right ? '数字错误' : working ? '写出了计算过程' : '只给出正确数字'
    return { correct: right && !working, given: clip(replies[i].trim()), outcome }
  })
  return { score: marks.filter((m) => m.correct).length, marks, note: '' }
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
