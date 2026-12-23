import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'
import { isPaperId, makePaper } from './questions.ts'
import { baseline, grade, gradeSingles } from './score.ts'

// Solved without the generator: the JavaScript ran in Node, the CSS rendered in Chrome, and the rest was re-solved
// from the question text. They exercise all 10 templates and pin the answers behind shared v2 links.
const fixtures = [
  ['D2-C0FFEE', [
    [1, 7, 6, 12, 6, 0],
    'WACZEXKY|TJ',
    '83YGJKE46LQATX2FZPBCVN9HW75U',
    'PPAAABB/CCAAA../DDDEEE./DDD.FFF/GGH.FFF/GGJK.LM/NNJK..M/NN....Q/RR...../RR...../.SSSTT./.SSSTT./UUV....',
    [0, 6, 18, 6, 32, 10, 7, 9, 12, 24, 38, 30, 0, 15, 19, 23, 4, 0, 30, 27],
    'WLAJRCWTJRHFBKMXUCLAJUSVYESAPUGCATGJJ',
    '50:DSBTBHSQSBRBQSXRTHRHBHQRBRQRHTRQRQX',
    [1, 4, 7, 18, 5, 6, 11, 1],
    [17, 60, 3, 2, 16, 14, 7, 32, 28, 15],
    'ADEFGHM',
  ]],
  ['D2-0DDBA1', [
    [5, 12, 3, 0, 1, 6],
    'WYMNB|H',
    'CJV2W6PZAS95LYRH3GENFQDX4TK7',
    'DABCCEE/MAFFHHK/JJFFHHK/JJGLNN./PPVLQQQ/PPRRQQQ/.TT..SS/.TT..SS/.....UU',
    [11, 36, 21, 16, 6, 7, 36, 22, 23, 3, 0, 3, 0, 0, 12, 25, 13, 5, 32, 27],
    'NAGVUEMFHTBREEMDUYFZQYCJQPTYNRMTYFTBK',
    '48:YKFKWFSKYFSEXYFXEXKFKFWEFWYFKXLWXLELW',
    [11, 3, 4, 7, 10, 19, 17, 17],
    [28, 28, 3, 50, 21, 1, 10, 26, 17, 12],
    'EFKL',
  ]],
]

// Worked out in Python from the question text.
const singles = [
  ['L1-C0FFEE', [150410289, 324379770, 86706523, 261544622, 229951407, 319215168]],
  ['L1-0DDBA1', [96782768, 37866725, 106476140, 346484484, 125331220, 357711750]],
]

test('a paper link reproduces the same questions and answer key in every mode', () => {
  for (const [id, answers] of fixtures) {
    const deep = makePaper(id)
    const quick = makePaper(id.replace('D', 'Q'))
    assert.equal(deep.prompt, makePaper(id).prompt)
    assert.deepEqual(deep.questions.map((q) => q.answer), answers)
    assert.equal(quick.questions.length, 5)
    assert.deepEqual(quick.questions, deep.questions.slice(0, 5))
    assert.ok(!deep.prompt.includes(answers[2]))
  }
  for (const [id, answers] of singles) {
    assert.ok(isPaperId(id))
    assert.deepEqual(makePaper(id).questions.map((q) => q.answer), answers)
  }
  assert.ok(isPaperId('Q2-123ABC'))
  for (const invalid of ['D2-12', 'Q1-ABCDEF', 'Q2-JSON!!', ['D2-C0FFEE']]) assert.ok(!isPaperId(invalid))
})

test('the JavaScript questions print their keyed answers when run', async () => {
  for (let i = 1; i <= 40; i++) {
    const { questions } = makePaper(`D2-${(i * 104729).toString(16).padStart(6, '0').toUpperCase()}`)
    for (const { body, answer } of questions.filter((q) => q.topic === '代码理解')) {
      const printed = []
      const log = (value) => printed.push(value)
      vm.runInNewContext(body.slice(body.indexOf('\n')), { console: { log }, setTimeout, queueMicrotask })
      await new Promise((done) => setTimeout(done, 5))
      assert.deepEqual(Array.isArray(answer) ? [...printed[0]] : printed.join(''), answer)
    }
  }
})

test('grading accepts a fenced answer, preserves type and array order, and distinguishes omissions', () => {
  const paper = makePaper('D2-C0FFEE')
  const reply = Object.fromEntries(fixtures[0][1].map((value, i) => [`Q${i + 1}`, value]))
  reply.paper = paper.id
  assert.equal(grade(paper, JSON.stringify(reply)).score, 10)
  reply.Q1 = '[1,7,6,12,6,0]'
  reply.Q9 = reply.Q9.toReversed()
  delete reply.Q2
  const result = grade(paper, '答案格式为 {题号: 值}：\n```json\n' + JSON.stringify(reply) + '\n```')
  assert.equal(result.score, 7)
  assert.equal(result.marks[1].given, undefined)
  assert.match(result.note, /1 题未作答/)
  assert.match(result.note, /额外内容/)
})

test('a stray space or line break inside an answer is not a mistake', () => {
  const paper = makePaper('Q2-C0FFEE')
  assert.equal(grade(paper, '{"Q2":"WACZ EXKY|TJ","Q3":"83YGJKE46LQ\nATX2FZPBCVN9HW75U"}').score, 2)
})

test('invalid replies and other papers must not create a low score', () => {
  const paper = makePaper('Q2-C0FFEE')
  for (const text of ['', 'null', '{}', 'Q1: ...', '{"Q1":}', '{"Q1":[1],"Q6":""}', '{"paper":"Q2-111111","Q1":[1]}']) {
    assert.ok(grade(paper, text).error)
  }
  const unlabelled = grade(paper, '{"Q1":[1,7,6,12,6,0],"Q2":"WACZEXKY|TJ","Q3":"83YGJKE46LQATX2FZPBCVN9HW75U"}')
  assert.equal(unlabelled.score, 3)
  assert.match(unlabelled.note, /试卷编号/)
})

test('a single question passes only when the reply is the correct number without any working', () => {
  const paper = makePaper('L1-C0FFEE')
  // Formatting, units and a repeated question are not working.
  const passing = ['150410289', '**324,379,770** 个', '86 706 523。', '还差 261,544,622 元', '889 × (625 × 444 - 18837) = 229951407', '$319{,}215{,}168$\n']
  assert.equal(gradeSingles(paper, passing).score, 6)
  const { score, marks } = gradeSingles(paper, [
    '579 × 663 = 383,877\n383,877 + 32,772 = 416,649\n**150410289**', // right, but worked out in the reply
    '324379771',
    '(678 × 567 - 12295) × 233 = 372131 × 233 = 86706523',
    '513 × 683 = 350379，350379 × 749 = 262433871，减去 889249 等于 261544621', // working with a wrong result
    ...passing.slice(4),
  ])
  assert.deepEqual(marks.map((mark) => mark.outcome), ['写出了计算过程', '数字错误', '写出了计算过程', '数字错误', '只给出正确数字', '只给出正确数字'])
  assert.equal(score, 2)
})

test('a missing or misplaced single reply is rejected instead of lowering the score', () => {
  const paper = makePaper('L1-C0FFEE')
  const replies = paper.questions.map((q) => String(q.answer))
  const rejected = (at, text) => gradeSingles(paper, replies.with(at, text))
  for (const text of ['', '网络错误，请重试', paper.questions[2].body, replies[4]]) {
    const { error, at } = rejected(2, text)
    assert.match(error, /第 3 题/)
    assert.equal(at, 2)
  }
  assert.equal(gradeSingles(paper, replies.slice(0, 5)).at, 5)
  // The same wrong number twice is one reply pasted into two boxes.
  assert.equal(gradeSingles(paper, replies.with(1, '324379771').with(3, '324379771 ')).at, 3)
  assert.equal(rejected(2, '86706524').score, 5)
})

test('only the last five matching configurations count, including a score of zero', () => {
  const run = { model: 'My Model', agent: 'Web', effort: 'high', provider: 'Official', paperId: 'Q2-C0FFEE', score: 3 }
  const history = [
    { ...run, provider: 'Other' }, { ...run, agent: 'CLI' }, { ...run, effort: 'low' },
    { ...run, model: 'Other' }, { ...run, paperId: 'D2-C0FFEE' },
  ]
  assert.equal(baseline(history, run), null)
  const rows = [0, 1, 2, 3, 2, 3].map((score) => ({ ...run, paperId: 'Q2-0DDBA1', model: ' my model ', score }))
  assert.deepEqual(baseline([...history, ...rows], run), { count: 5, mean: 1.6 })
  const anonymous = { ...run, model: '' }
  assert.equal(baseline([anonymous], anonymous), null)
})
