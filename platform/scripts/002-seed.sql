-- Demo data for an empty database only; this file runs on every start.
insert into models (id, name, vendor, icon, color, "sortOrder")
select * from (values
  ('claude-opus-5-5', 'Claude Opus 5.5', 'Anthropic', 'claude', '#d97757', 10),
  ('gpt-5-5', 'GPT-5.5', 'OpenAI', 'gpt', '#10a37f', 20),
  ('gemini-3-1-pro', 'Gemini 3.1 Pro', 'Google', 'gemini', '#4285f4', 30),
  ('glm-5-4', 'GLM-5.4', 'Zhipu AI', 'glm', '#3b5bdb', 40),
  ('deepseek-v4-pro', 'DeepSeek V4 Pro', 'DeepSeek', '', '#4d6bfe', 50)
) as v(id, name, vendor, icon, color, sort_order)
where not exists (select 1 from models)
on conflict (id) do nothing;

insert into prompts ("ownerId", title, summary, body, category, "timeLimitSec", "platformStatus", "sortOrder")
select 'system', v.title, v.summary, v.body, v.category, v.limit_sec, 'approved', v.sort_order
from (values
  (
    '独立咖啡烘焙品牌官网',
    '为一家小型咖啡烘焙工坊设计单页官网，包含产地故事、豆单与订阅入口。',
    E'请为一家名为「北纬 23」的独立咖啡烘焙工坊设计并实现一个完整的单页官网。\n\n要求：\n1. 首屏介绍品牌与本季主推豆子，有明确的行动按钮。\n2. 「豆单」区块列出至少 6 款咖啡豆，包含产地、处理法、风味描述与价格，支持按烘焙度筛选。\n3. 「订阅」区块提供 3 档订阅方案对比。\n4. 移动端与桌面端都要有良好布局。\n5. 只输出一个可直接在浏览器打开的 HTML 文件，样式与脚本全部内联，不得请求任何外部资源。',
    '官网与落地页', 600, 10
  ),
  (
    '雨夜街角拉面摊微缩场景',
    '用原生 WebGL 或内联 Three.js 构建一个可旋转观察的雨夜拉面摊微缩场景。',
    E'创建一个可交互的 3D 微缩场景：雨夜城市街角的一家拉面摊。\n\n要求：\n1. 场景为桌面摆件尺度的「微缩模型」视角，带底座。\n2. 包含拉面摊棚、灯笼、长凳、蒸汽、路灯与积水反光。\n3. 有持续的雨滴粒子与灯笼的柔和光晕。\n4. 鼠标拖拽可旋转视角，滚轮缩放。\n5. 只输出一个 HTML 文件，所有代码内联，不得从网络加载库或贴图（如需 Three.js 请自行实现最小渲染器或使用 WebGL 原生 API）。',
    '微缩场景', 900, 20
  ),
  (
    '可拖拽的看板任务管理工具',
    '实现一个三列看板，支持拖拽排序、新增编辑任务与本地持久化。',
    E'实现一个看板（Kanban）任务管理工具。\n\n要求：\n1. 三列：待办、进行中、已完成。\n2. 任务卡片支持拖拽在列之间移动与列内排序。\n3. 支持新增、编辑、删除任务，任务包含标题、描述、优先级标签。\n4. 数据保存在 localStorage，刷新后不丢失。\n5. 键盘可操作，具备基本的无障碍属性。\n6. 只输出一个 HTML 文件，所有代码内联。',
    '交互工具', 600, 30
  )
) as v(title, summary, body, category, limit_sec, sort_order)
where not exists (select 1 from prompts where "ownerId" = 'system');

insert into settings (key, value) values
  ('harness', '{"enabled": true, "model": "deepseek/deepseek-v4.1-flash-1214", "approveThreshold": 0.85, "rejectThreshold": 0.85, "rubric": "", "defaultTimeLimitSec": 3600, "maxTimeLimitSec": 5400}'::jsonb)
on conflict (key) do nothing;
