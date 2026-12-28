import { describe, expect, it } from 'vitest'
import { buildAgentPrompt } from '@/lib/agent-prompt'
import { apiMarkdown, promptFields } from '@/lib/api-docs'
import { formatResultShareMeta } from '@/lib/share'
import { translateQuickCheckMessage } from '@/lib/i18n/messages'

describe('site language content', () => {
  it('renders the API reference in both languages without translating stored category values', () => {
    expect(apiMarkdown('zh')).toContain('## 调用流程')
    expect(apiMarkdown('en')).toContain('## Workflow')
    expect(apiMarkdown('en')).toContain('original Chinese enum values')
    expect(promptFields('en').find(([name]) => name === 'category')?.[2]).toContain('物理与仿真')
  })

  it('writes agent instructions in English while preserving the original task text', () => {
    const text = buildAgentPrompt(
      {
        prompt: {
          id: '06b4e6a8-e5a2-45b0-8124-79bf190a64c0',
          title: '真实熔岩灯模拟',
          summary: '用单文件 HTML 实现交互式熔岩灯。',
          category: '物理与仿真',
          listed: true,
          thumbnail: null,
        },
        model: { id: 'opus-5-6', name: 'Opus-5.6', vendor: 'Anthropic', icon: 'claude', color: '#d97706', releaseDate: '' },
        effort: 'high',
        apiKey: 'fa_test_key',
      },
      { locale: 'en' },
    )

    expect(text).toContain('Task: 真实熔岩灯模拟')
    expect(text).toContain('category: 物理与仿真')
    expect(text).toContain('The API key is:')
    expect(text).toContain('api.md?lang=en')
    expect(text).not.toContain('执行任务：')
  })

  it('keeps submitted share text unchanged when it matches interface phrases', () => {
    const meta = formatResultShareMeta(
      {
        id: 'result-1',
        promptTitle: '物理与仿真',
        promptHidden: false,
        promptSummary: '',
        promptCategory: '物理与仿真',
        modelName: 'Opus-5.6',
        effort: 'high',
        durationSec: 90,
        agent: '',
        provider: '',
        authorName: '平台',
        authorNameKey: null,
        hasThumbnail: false,
      },
      'en',
    )

    expect(meta.title).toBe('Opus-5.6 (High) · 物理与仿真')
    expect(meta.description).toContain('[Physics & simulation] 物理与仿真')
    expect(meta.description).toContain('Submitted by 平台')
  })

  it('translates quick-check grader feedback without touching question content', () => {
    expect(translateQuickCheckMessage('en', '请先粘贴模型的回答。')).toBe("Paste the model's answer first.")
    expect(translateQuickCheckMessage('en', '第 2 题没有找到答案，请粘贴模型的完整回复。')).toBe(
      "No answer was found for question 2. Paste the model's complete reply.",
    )
    expect(translateQuickCheckMessage('en', '回答未标注试卷编号，请核对题目。 已忽略额外内容，格式偏差不扣分。 2 题未作答，按错误计。')).toBe(
      'The paper ID is missing. Check the questions. Extra content was ignored; formatting differences do not affect the score. 2 unanswered questions were counted as incorrect.',
    )
    expect(translateQuickCheckMessage('en', '对下面的字符串依次执行')).toBe('对下面的字符串依次执行')
  })

  it('translates only explicit system placeholder metadata', () => {
    const meta = formatResultShareMeta(
      {
        id: 'result-1',
        promptTitle: 'secret prompt title',
        promptHidden: true,
        promptSummary: 'secret prompt summary',
        promptCategory: '物理与仿真',
        modelName: 'Opus-5.6',
        effort: 'default',
        durationSec: 0,
        agent: '',
        provider: '',
        authorName: '平台',
        authorNameKey: '平台',
        hasThumbnail: false,
      },
      'en',
    )

    expect(meta.title).toBe('Opus-5.6 · Private prompt')
    expect(meta.description).not.toContain('Submitted by')
    expect(meta.description).not.toContain('secret prompt title')
    expect(meta.description).not.toContain('secret prompt summary')
    expect(meta.description).not.toContain('Physics & simulation')
    expect(meta.description).not.toContain('物理与仿真')
  })

})
