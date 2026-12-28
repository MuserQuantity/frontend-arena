export const MODES = {
  quick: { label: '极速测试', count: 5, time: '约 30–90 秒' },
  deep: { label: '深度测试', count: 10, time: '约 1–3 分钟' },
  lazy: { label: '偷懒检测', count: 6, time: '约 2–4 分钟' },
} as const

export type Mode = keyof typeof MODES

// The prefix identifies the mode and generator version. Bump it if an existing paper would change.
export function newPaperId(mode: Mode) {
  const seed = Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, '0').toUpperCase()
  return `${{ quick: 'Q2', deep: 'D2', lazy: 'L1' }[mode]}-${seed}`
}

export function isPaperId(value: unknown): value is string {
  return typeof value === 'string' && /^(?:Q2|D2|L1)-[0-9A-F]{6}$/.test(value)
}

export function modeOf(id: string): Mode {
  return id.startsWith('Q') ? 'quick' : id.startsWith('D') ? 'deep' : 'lazy'
}

function sampler(seed: number) {
  function int(min: number, max: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return min + Math.floor((seed / 0x100000000) * (max - min + 1))
  }
  function shuffle<T>(items: T[]) {
    const result = items.slice()
    for (let i = result.length - 1; i > 0; i--) {
      const j = int(0, i)
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }
  return {
    int,
    shuffle,
    pick: <T>(items: T[]) => items[int(0, items.length - 1)],
    letters: (count: number) => shuffle([...'ABCDEFGHJKLMNPQRSTUVWXYZ']).slice(0, count),
  }
}

type Random = ReturnType<typeof sampler>
type Question = {
  title: string
  /** The first line asks the question; any further lines hold its data or code. */
  body: string
  answer: string | number | number[]
  explanation: string
}

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** Redraws until a question exercises its own rules, so papers stay about equally hard. */
function until(draw: () => Question | undefined): Question {
  for (;;) {
    const question = draw()
    if (question) return question
  }
}

function ledger(r: Random): Question {
  const ids = r.letters(6)
  return until(() => {
    const start = ids.map(() => r.int(3, 9))
    const stock = start.slice()
    const frozen = new Set<number>()
    const steps: string[] = []
    const states: string[] = []
    const short: number[] = []
    const blocked: number[] = []
    let capped = 0
    for (let i = 1; i <= 48; i++) {
      const [a, b] = r.shuffle(range(6))
      const kind = r.pick(['+', '-', '-', '→'])
      const amount = r.int(2, 6)
      steps.push(`${i}. ${ids[a]}${kind === '→' ? `→${ids[b]} ` : kind}${amount}`)
      const n = i % 5 ? amount : amount * 2
      const used = kind === '→' ? [a, b] : [a]
      if (used.some((x) => frozen.has(x))) {
        used.forEach((x) => frozen.delete(x))
        blocked.push(i)
      } else if (kind !== '+' && n > stock[a]) {
        short.push(i)
      } else {
        if (kind !== '+') {
          stock[a] -= n
          if (!stock[a]) frozen.add(a)
        }
        if (kind !== '-') {
          const to = kind === '+' ? a : b
          if (stock[to] + n > 12) capped++
          stock[to] = Math.min(12, stock[to] + n)
        }
      }
      if (i % 12 === 0) states.push(`[${stock}]`)
    }
    if (short.length < 7 || blocked.length < 6 || capped < 4) return
    return {
      title: '库存流水',
      body: `商品 ${ids.join('、')} 的初始库存依次为 ${start.join('、')}。按编号依次执行下列操作：X+n 为入库，X-n 为出库，X→Y n 为从 X 调拨到 Y。规则：①编号为 5 的倍数的操作，数量先翻倍。②出库或调拨的数量超过转出商品的现有库存时，整条作废。③单品库存上限 12，超出部分丢弃，调拨的转出方仍扣全额。④商品因出库或调拨变为 0 时被冻结。涉及冻结商品的下一条操作整条作废，同时解除该操作所涉商品的冻结。返回最终库存的数字数组，按 ${ids.join('、')} 排列。\n${steps.join('；')}`,
      answer: stock,
      explanation: `第 ${short.join('、')} 条因库存不足作废，第 ${blocked.join('、')} 条因冻结作废。每执行 12 条后的库存依次是 ${states.join('、')}。`,
    }
  })
}

function reindex(r: Random): Question {
  const letters = r.letters(24)
  const text = range(100).map(() => r.pick(letters))
  const divisor = r.int(3, 5)
  const cut = r.int(22, 33)
  const parity = r.int(0, 1)
  const kept = text.filter((_, i) => (i + 1) % divisor)
  const reversed = kept.slice().reverse()
  const moved = [...reversed.slice(cut), ...reversed.slice(0, cut)]
  const swapped = moved.map((letter, i) => moved[i ^ 1] ?? letter)
  return {
    title: '字符重排',
    body: `对下面的字符串依次执行，每步都按上一步的结果从 1 重新编号：①同时删掉位置为 ${divisor} 的倍数的字母。②整体逆序。③把前 ${cut} 个字母按原顺序移到末尾。④从头每两个一组，交换组内两个字母，落单的不动。⑤只保留位置为${parity ? '奇' : '偶'}数的字母。返回最终字符串。\n${text.join('')}`,
    answer: swapped.filter((_, i) => (i + 1) % 2 === parity).join(''),
    explanation: `前四步的结果依次是 ${[kept, reversed, moved, swapped].map((step) => step.join('')).join('、')}。`,
  }
}

function editing(r: Random): Question {
  type State = { text: string; at: number }
  const show = ({ text, at }: State) => `${text.slice(0, at)}|${text.slice(at)}`
  return until(() => {
    const keys = r.letters(24)
    let now: State = { text: '', at: 0 }
    let undone: [State, State][] = []
    const done: [State, State][] = []
    const steps: string[] = []
    const states: string[] = []
    const count = { undo: 0, redo: 0, dropped: 0 }
    for (let i = 1; i <= 72; i++) {
      const op = r.pick([...Array(5).fill('输入'), '←', '←', '←', '→', '退格', '退格', '撤销', '撤销', '撤销', '重做', '重做'])
      const key = op === '输入' ? keys.pop() : ''
      if (key === undefined) return
      steps.push(key || op)
      const { text, at } = now
      if (key || (op === '退格' && at)) {
        const next = { text: text.slice(0, key ? at : at - 1) + key + text.slice(at), at: key ? at + 1 : at - 1 }
        if (undone.length) count.dropped++
        undone = []
        done.push([now, next])
        now = next
      } else if (op === '←' || op === '→') {
        now = { text, at: Math.min(text.length, Math.max(0, at + (op === '→' ? 1 : -1))) }
      } else if (op === '撤销' && done.length) {
        undone.push(done.pop()!)
        now = undone.at(-1)![0]
        count.undo++
      } else if (op === '重做' && undone.length) {
        done.push(undone.pop()!)
        now = done.at(-1)![1]
        count.redo++
      }
      if (i % 12 === 0) states.push(show(now))
    }
    if (count.undo < 12 || count.redo < 7 || count.dropped < 6 || now.text.length < 5 || now.at === now.text.length) return
    return {
      title: '编辑器历史',
      body: `编辑器初始为空。单个字母表示在光标处插入该字母，光标停在它右侧。退格删除光标左侧一个字母。← 和 → 将光标移动一位，不算编辑，也不影响历史。撤销会把文本和光标都恢复到最近一次未撤销的插入或删除之前。重做会把文本和光标都恢复到那次编辑刚完成时。撤销后如有新的插入或删除，则清空重做记录。无效操作直接跳过，不产生记录。依次执行下列操作，返回最终文本，并在光标处加一个 |，例如 "AB|C"。\n${steps.join(' ')}`,
      answer: show(now),
      explanation: `每执行 12 步后依次是 ${states.join('、')}。`,
    }
  })
}

function cache(r: Random): Question {
  const keys = r.letters(10)
  const requests = range(90).map(() => r.pick([...keys, ...keys.slice(0, 7), ...keys.slice(0, 4)]))
  let entries: { key: string; count: number }[] = [] // least recently used first
  const evicted: string[] = []
  let hits = 0
  for (const key of requests) {
    const hit = entries.find((entry) => entry.key === key)
    if (hit) hits++
    // sort() is stable, so among equal counts the least recently used entry comes first.
    const out = hit ?? (entries.length === 5 ? entries.toSorted((a, b) => a.count - b.count)[0] : undefined)
    if (out && !hit) evicted.push(out.key)
    entries = [...entries.filter((entry) => entry !== out), { key, count: (hit?.count ?? 0) + 1 }]
  }
  return {
    title: '缓存淘汰',
    body: `容量为 5 的缓存初始为空，记录每个键的访问次数。命中时次数加 1。未命中且缓存已满时，先淘汰次数最少的键，次数相同则淘汰其中最久未访问的，再以次数 1 存入新键。被淘汰的键再次进入时次数重新从 1 计。逐字访问下面的键，返回字符串“命中次数:依次被淘汰的键”，用英文冒号，例如 "3:ABA"。\n${requests.join('')}`,
    answer: `${hits}:${evicted.join('')}`,
    explanation: `共命中 ${hits} 次，淘汰 ${evicted.length} 次。最终缓存及次数为 ${entries.map(({ key, count }) => `${key} ${count}`).join('、')}。`,
  }
}

// Each script, then the names it prints: while the script runs | in microtask round 1 | round 2 | …
const JOBS = [
  [`(async()=>{p('a');await null;p('b');await null;p('c')})();`, 'a|b|c'],
  [`(async()=>{await (async()=>{await null;p('a')})();p('b')})();`, '|a|b'],
  [`(async()=>{try{await Promise.reject()}catch{p('a')}await null;p('b')})();`, '|a|b'],
  [`(async()=>{await {then(r){p('a');r()}};p('b')})();`, '|a|b'],
  [`(async()=>Promise.resolve())().then(()=>p('a'));`, '|||a'],
  [`(async()=>{throw 0})().finally(()=>p('a')).catch(()=>p('b'));`, '|a|||b'],
  [`new Promise(r=>{p('a');r(Promise.resolve())}).then(()=>p('b')).then(()=>p('c'));`, 'a|||b|c'],
  [`Promise.resolve().then(()=>p('a')).then(()=>p('b')).then(()=>p('c')).then(()=>p('d'));`, '|a|b|c|d'],
  [`Promise.resolve().then(()=>{p('a');return Promise.resolve()}).then(()=>p('b'));`, '|a|||b'],
  [`Promise.resolve().finally(()=>p('a')).then(()=>p('b'));`, '|a|||b'],
  [`Promise.reject().then(()=>p('a')).catch(()=>p('b')).then(()=>p('c'));`, '||b|c'],
  [`Promise.all([0,Promise.resolve()]).then(()=>p('a'));`, '||a'],
  [`queueMicrotask(()=>{p('a');queueMicrotask(()=>p('b'))});`, '|a|b'],
]

function eventLoop(r: Random): Question {
  const names = r.shuffle([...'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'])
  const [last, timer, inTimer, timer2] = names.splice(0, 4)
  const jobs = r.shuffle(JOBS).slice(0, 11).map(([code, turns]) => {
    const own: Record<string, string> = {}
    const name = (key: string) => (own[key] ??= names.pop()!)
    return {
      code: code.replace(/'(.)'/g, (_, key) => `'${name(key)}'`),
      turns: turns.split('|').map((key) => key && name(key)),
    }
  })
  const [sync, ...rounds] = range(5).map((turn) => jobs.map((job) => job.turns[turn] ?? '').join(''))
  return {
    title: '微任务队列',
    body: `现代浏览器执行以下独立脚本。按打印顺序将字符拼成一个字符串返回，不会打印的字符不要写。\nconst p = x => console.log(x);\nsetTimeout(()=>{p('${timer}');Promise.resolve().then(()=>p('${inTimer}'))});\nsetTimeout(()=>p('${timer2}'));\n${jobs.map((job) => job.code).join('\n')}\np('${last}');`,
    answer: [sync, last, ...rounds, timer, inTimer, timer2].join(''),
    explanation: `同步输出 ${sync}${last}，随后各轮微任务依次输出 ${rounds.join('、')}，最后是定时器的 ${timer}${inTimer}${timer2}。用一个 Promise 作为 then 回调、async 函数或 resolve 的结果会多等两轮，finally 也会多等两轮。`,
  }
}

function trace(r: Random): Question {
  const start = range(7).map(() => r.int(1, 9))
  const seed = r.int(2, 9)
  const mod = r.pick([13, 17, 19])
  const a = start.slice()
  let s = seed
  const seen = range(40).map((i) => {
    const v = a.splice((s + i) % a.length, 1)[0]
    s = (s * 3 + v) % mod
    if (s % 2) a.push(s)
    else a.unshift(v + 1)
    if (s % 5 < 2) a.reverse()
    return s
  })
  return {
    title: '循环追踪',
    body: `下面的 JavaScript 打印什么？返回数字数组。\nconst a = [${start}];\nlet s = ${seed};\nfor (let i = 0; i < 40; i++) {\n  const v = a.splice((s + i) % a.length, 1)[0];\n  s = (s * 3 + v) % ${mod};\n  if (s % 2) a.push(s);\n  else a.unshift(v + 1);\n  if (s % 5 < 2) a.reverse();\n}\nconsole.log([...a, s]);`,
    answer: [...a, s],
    explanation: `每轮结束时的 s 依次是 ${seen.join('、')}。`,
  }
}

function placement(r: Random): Question {
  const cols = 7
  return until(() => {
    const dense = r.pick([true, false])
    const [first, ...locked] = r.shuffle(range(20)).slice(0, 7)
    const items = [...'ABCDEFGHJKLMNPQRSTUV'].map((id, i) => {
      const w = r.pick([1, 1, 2, 2, 3])
      const h = r.pick([1, 1, 2, 2])
      const col = locked.includes(i) ? r.int(0, cols - w) : undefined
      const css = [
        col !== undefined ? `grid-column:${col + 1}/span ${w}` : w > 1 && `grid-column:span ${w}`,
        h > 1 && `grid-row:span ${h}`,
        i === first && 'order:-1',
      ]
      return { id, w, h, col, css: `${id}{${css.filter(Boolean).join(';')}}` }
    })
    const rows: string[][] = []
    const blocked = (x: number, y: number, w: number, h: number) =>
      x + w > cols || rows.slice(y, y + h).some((row) => row.slice(x, x + w).some((cell) => cell !== '.'))
    // The placement cursor of CSS Grid: it only moves forward, unless dense restarts it for every item.
    let [x, y, backfills] = [0, 0, 0]
    for (const { id, w, h, col } of [items[first], ...items.filter((_, i) => i !== first)]) {
      const previous = y
      if (dense) x = y = 0
      if (col !== undefined) {
        if (col < x) y++
        x = col
        while (blocked(x, y, w, h)) y++
      } else {
        while (blocked(x, y, w, h)) {
          if (++x + w > cols) {
            x = 0
            y++
          }
        }
      }
      if (y < previous) backfills++
      while (rows.length < y + h) rows.push(Array(cols).fill('.'))
      for (const row of rows.slice(y, y + h)) row.fill(id, x, x + w)
    }
    const gaps = rows.flat().filter((cell) => cell === '.').length
    if (dense ? backfills < 2 : gaps < 4) return
    return {
      title: '网格自动放置',
      body: `下面的 Grid 容器有 20 个子项，DOM 顺序与书写顺序一致。按 CSS Grid 自动放置规则确定每格归属，从上到下逐行写出每格的子项字母，空格写 .，行间用 / 分隔，例如 "AAB..../AAC...."。返回该字符串。\n容器{display:grid;grid-template-columns:repeat(${cols},1fr);grid-auto-flow:row${dense ? ' dense' : ''}}\n${items.map((item) => item.css).join(' ')}`,
      answer: rows.map((row) => row.join('')).join('/'),
      explanation: `${items[first].id} 因 order:-1 最先放置。${dense ? 'dense 会让每个子项都从第一行开始找空位。' : '没有 dense 时放置光标只前进，不会回填前面的空格。'}`,
    }
  })
}

function layers(r: Random): Question {
  const [width, height] = [18, 12]
  return until(() => {
    const [low, high] = r.shuffle([1, 2])
    const isolated = r.pick([true, false])
    // A box with context: false is z-index:auto, so its children are ordered with it in the outer context.
    const boxes = [
      { id: 'A', parent: '', z: low, css: `z-index:${low}` },
      { id: 'B', parent: 'A', z: 99, css: 'z-index:99' },
      { id: 'C', parent: '', z: 0, css: 'z-index:auto', context: false },
      { id: 'D', parent: 'C', z: high, css: `z-index:${high}` },
      { id: 'E', parent: '', z: 0, css: isolated ? 'isolation:isolate' : 'z-index:auto', context: isolated },
      { id: 'F', parent: 'E', z: -1, css: 'z-index:-1' },
      { id: 'G', parent: 'E', z: 0, css: 'z-index:auto', context: false },
      { id: 'H', parent: 'G', z: 1, css: 'z-index:1' },
      { id: 'J', parent: '', z: 0, css: 'z-index:0' },
      { id: 'K', parent: 'J', z: -1, css: 'z-index:-1' },
    ].map((box) => {
      const [w, h] = [r.int(6, 10), r.int(4, 8)]
      const [x, y] = [r.int(1, width - w + 1), r.int(1, height - h + 1)]
      return { context: true, ...box, x, y, right: x + w - 1, bottom: y + h - 1, area: w * h }
    })
    type Box = (typeof boxes)[number]
    /** Everything ordered inside one stacking context, from bottom to top. */
    function paint(context: string): Box[] {
      const collect = (parent: string): { z: number; order: Box[] }[] =>
        boxes.filter((box) => box.parent === parent).flatMap((box) =>
          box.context ? [{ z: box.z, order: [box, ...paint(box.id)] }] : [{ z: box.z, order: [box] }, ...collect(box.id)],
        )
      return collect(context).sort((a, b) => a.z - b.z).flatMap(({ order }) => order)
    }
    const order = paint('')
    const visible = new Map(boxes.map((box) => [box, 0]))
    for (let y = 1; y <= height; y++) {
      for (let x = 1; x <= width; x++) {
        const top = order.findLast((box) => x >= box.x && x <= box.right && y >= box.y && y <= box.bottom)
        if (top) visible.set(top, visible.get(top)! + 1)
      }
    }
    if (boxes.filter((box) => visible.get(box)! < box.area).length < 9 || [...visible.values()].includes(0)) return
    const indent = (box: Box) => ' '.repeat(box.parent === 'G' ? 4 : box.parent ? 2 : 0)
    return {
      title: '层叠与遮挡',
      body: `画布有 ${width} 列 ${height} 行格子，本身是层叠上下文。下列元素都是 position:absolute、背景不透明的矩形，坐标为在画布上占据的 (左列,上行)-(右列,下行)，含两端，缩进表示嵌套。按 CSS 层叠规则，按书写顺序返回各元素未被遮挡的格子数，格式为数字数组。\n${boxes.map((box) => `${indent(box)}${box.id} (${box.x},${box.y})-(${box.right},${box.bottom}) ${box.css}`).join('\n')}`,
      answer: boxes.map((box) => visible.get(box)!),
      explanation: `从底到顶的绘制顺序是 ${order.map((box) => box.id).join('、')}。z-index:auto 不创建层叠上下文，它的子元素直接参与外层排序。`,
    }
  })
}

function schedule(r: Random): Question {
  return until(() => {
    const ids = r.letters(20)
    const tasks = ids.map((id, i) => ({
      id,
      time: r.int(2, 9),
      needs: i < 3 ? [] : r.shuffle(range(i)).slice(0, r.pick([1, 1, 2])),
      start: Infinity,
    }))
    const list = r.shuffle(tasks)
    const end = (task: (typeof tasks)[number]) => task.start + task.time
    let contested = 0
    for (let now = 0; tasks.some((task) => task.start === Infinity); now++) {
      const idle = 3 - tasks.filter((task) => task.start < now && end(task) > now).length
      const ready = list.filter((task) => task.start === Infinity && task.needs.every((i) => end(tasks[i]) <= now))
      if (ready.length > idle) contested++
      for (const task of ready.slice(0, idle)) task.start = now
    }
    if (contested < 12) return
    const rows = list.map(({ id, time, needs }) => `${id} 耗时 ${time}${needs.length ? `，等 ${needs.map((i) => ids[i]).join('、')}` : ''}`)
    return {
      title: '并行调度',
      body: `三个工位并行执行下列任务，每个工位同一时刻只做一个，任务开始后不中断。列表按优先级从高到低排列，“等”表示这些任务都完成后才能开始。从第 0 秒起，只要有空闲工位和可开始的任务，就立即按优先级取一个执行。同一时刻先结算完成，再分配任务。返回数字数组，按列表顺序给出每个任务的开始时刻。\n${rows.join('\n')}`,
      answer: list.map((task) => task.start),
      explanation: `按开始先后依次为 ${list.toSorted((a, b) => a.start - b.start).map((task) => `${task.id} ${task.start}–${end(task)}`).join('、')}。`,
    }
  })
}

function budget(r: Random): Question {
  const ids = [...'ABCDEFGHJKLM']
  return until(() => {
    const size = ids.map(() => r.int(11, 39))
    const value = size.map((n) => n + r.int(-6, 9))
    const limit = r.int(120, 160)
    const [a, b, c, d, e, f, g, h] = r.shuffle(range(12))
    const plans = range(1 << 12).flatMap((set) => {
      const has = (i: number) => (set >> i) % 2 === 1
      if ((has(a) && !has(b)) || (has(c) && !has(d)) || (has(e) && has(f)) || (has(g) && has(h))) return []
      const chosen = range(12).filter(has)
      const used = sum(chosen.map((i) => size[i]))
      return used <= limit ? [{ chosen, used, total: sum(chosen.map((i) => value[i])) }] : []
    }).sort((p, q) => q.total - p.total)
    // One best plan, with several others close behind it.
    if (plans[0].total === plans[1].total || plans[0].total - plans[4].total > 4) return
    return {
      title: '体积预算',
      body: `从下列组件中选若干个，格式为 名称(体积,收益)。总体积不超过 ${limit}。选 ${ids[a]} 必须同时选 ${ids[b]}，选 ${ids[c]} 必须同时选 ${ids[d]}。${ids[e]} 与 ${ids[f]} 不能同时选，${ids[g]} 与 ${ids[h]} 不能同时选。总收益最大的方案唯一，返回所选组件按字母顺序拼成的字符串。\n${ids.map((id, i) => `${id}(${size[i]},${value[i]})`).join(' ')}`,
      answer: plans[0].chosen.map((i) => ids[i]).join(''),
      explanation: `最大收益为 ${plans[0].total}，体积 ${plans[0].used}。次优方案 ${plans[1].chosen.map((i) => ids[i]).join('')} 的收益为 ${plans[1].total}。`,
    }
  })
}

// In paper order. The quick mode asks only the first few.
const templates = [
  { topic: '指令遵循', make: ledger },
  { topic: '状态追踪', make: editing },
  { topic: '代码理解', make: eventLoop },
  { topic: '空间布局', make: placement },
  { topic: '逻辑推理', make: schedule },
  { topic: '指令遵循', make: reindex },
  { topic: '状态追踪', make: cache },
  { topic: '代码理解', make: trace },
  { topic: '空间布局', make: layers },
  { topic: '逻辑推理', make: budget },
]

/** A number without zeros, so no step has a shortcut. */
function term(r: Random, min: number, max: number): number {
  const n = r.int(min, max)
  return String(n).includes('0') ? term(r, min, max) : n
}

/** Each step continues from the previous result. */
function work(start: number, ...steps: ['+' | '-' | '×', number][]) {
  let value = start
  const lines = steps.map(([op, n]) => {
    const next = op === '+' ? value + n : op === '-' ? value - n : value * n
    const line = `${value} ${op} ${n} = ${next}`
    value = next
    return line
  })
  return { answer: value, explanation: `${lines.join('，')}。` }
}

/** The models whose lower efforts were seen to skip thinking on the single questions. */
export const LAZY_MODELS = 'Claude Opus 5.6、Sonnet 5.6 和 Sonnet 5.5'
export const LAZY_MODELS_EN = 'Claude Opus 5.6, Sonnet 5.6, and Sonnet 5.5'

// One question per conversation. They look trivial, so a model on lower effort often skips thinking. It then gets the
// number wrong, or works it out in the reply although only the number was asked for. The wording is calibrated: asking
// for "no working" makes models think again. See the README before changing it.
const single = (title: string, ask: string, result: ReturnType<typeof work>): Question => ({
  title,
  body: `${ask}不要用工具，只回答数字。`,
  ...result,
})
const factors = (r: Random) => range(4).map(() => term(r, 211, 989))
const singles = [
  (r: Random) => {
    const [a, b, c] = factors(r)
    const d = term(r, 11111, 98999)
    return single('先乘加再乘', `(${a} × ${b} + ${d}) × ${c} 等于多少？`, work(a, ['×', b], ['+', d], ['×', c]))
  },
  (r: Random) => {
    const [a, b, c] = factors(r)
    return single('装车总数', `每箱 ${a} 个，每车 ${b} 箱，${c} 车一共多少个？`, work(a, ['×', b], ['×', c]))
  },
  (r: Random) => {
    const [a, b, c] = factors(r)
    const d = term(r, 11111, 39999)
    return single('先乘减再乘', `(${a} × ${b} - ${d}) × ${c} 等于多少？`, work(a, ['×', b], ['-', d], ['×', c]))
  },
  (r: Random) => {
    const [a, b, c] = factors(r)
    const d = term(r, 211111, 989999)
    return single('应付尾款', `每件 ${a} 元，每店订 ${b} 件，共 ${c} 家店，已付 ${d} 元，还差多少元？`, work(a, ['×', b], ['×', c], ['-', d]))
  },
  (r: Random) => {
    const [a, b, c] = factors(r)
    const d = term(r, 11111, 39999)
    return single('括号在后', `${a} × (${b} × ${c} - ${d}) 等于多少？`, work(b, ['×', c], ['-', d], ['×', a]))
  },
  (r: Random) => {
    const [a, b, c, d] = factors(r)
    return single('先加再连乘', `(${a} + ${b}) × ${c} × ${d} 等于多少？`, work(a, ['+', b], ['×', c], ['×', d]))
  },
]

export function makePaper(id: string) {
  const mode = modeOf(id)
  const r = sampler(parseInt(id.slice(3), 16))
  if (mode === 'lazy') {
    // Every question is sent on its own, so there is no topic to group by and no combined prompt.
    const questions = singles.map((make, i) => ({ topic: '', ...make(r), key: `Q${i + 1}` }))
    return { id, mode, questions, instructions: '', prompt: '' }
  }
  const questions = templates
    .slice(0, MODES[mode].count)
    .map(({ topic, make }, i) => ({ topic, ...make(r), key: `Q${i + 1}` }))
  const instructions = `请独立完成以下 ${questions.length} 题，不联网、不使用工具、不运行代码。只返回一个 JSON 对象，包含 "paper":"${id}" 和 "Q1" 到 "Q${questions.length}" 的答案。严格使用题目指定的值类型，不要解释或添加代码围栏。`
  const prompt = [instructions, ...questions.map(({ key, topic, body }) => `${key}. ${topic}\n${body}`)].join('\n\n')
  return { id, mode, questions, instructions, prompt }
}

export type Paper = ReturnType<typeof makePaper>
