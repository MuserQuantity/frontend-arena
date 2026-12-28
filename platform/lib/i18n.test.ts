import { describe, expect, it } from 'vitest'
import { buildAgentPrompt } from '@/lib/agent-prompt'
import { apiMarkdown, promptFields } from '@/lib/api-docs'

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
})
