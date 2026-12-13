# 项目约定

## 题目添加 SOP

1. 阅读现有题目作为模板：`src/content/206-reverse-linked-list.mjs`（多解法、双行布局）或 `src/content/141-linked-list-cycle.mjs`（单解法）。
2. 新建 `src/content/<id>-<slug>.mjs`，ES module 默认导出题目对象：
   - 元信息：`id`（正整数）、`slug`（kebab-case）、`title`、`englishTitle`、`difficulty`、`tags`、`example { input, output }`。
   - `solutions[]`：每个解法需要 `id`、`num`、`tabLabel`、`tabSmall`、`title`、`sub`、`file`、`time`、`space`、`idea`、`speed`、`legend`、`scene`、`code`、`states`。
3. 编写 `code`（Java 代码行数组）和 `states`（唯一动画时间线）：
   - `line` 是 1-based 行号数组，每行必须落在 `code` 范围内。
   - 每个 state 必须包含 `nodes`、`edges`、`pointers`、`frames`、`hud { label, value }`、`line`、`explain`。
   - `nodes` 的 key 必须是 `scene.nodes` 中已声明的 id；未列出的节点会保留上一状态，隐藏节点用 `is-hidden`。
   - `edges` 的 `from` / `to` 必须是已声明节点，`kind` 只支持 `fwd`、`rev`、`built`。
   - `pointers` 的 `key` 在单个 state 内唯一；未绑定节点时必须提供 `unboundX` 或 `yPct`，可选 `yRef` 对齐某一行。
4. 多用例：解法可用 `cases` 替代解法层的 `scene` + `states`。每个用例包含 `label`、`input`、`output`、`scene`、`states`；当用例数大于 1 时，动画区自动显示用例切换条。`problem.example` 作为页头默认展示，通常与第一个用例一致。
5. 运行 `npm run validate`，通过后再运行 `npm run build` 生成 `dist/`。
6. `dist/` 是构建产物，不提交、不手动编辑；首页自动按 `id` 排序生成。

## 渲染约定

- 场景类型目前支持 `linked-list`、`array` 与 `binary-tree`。新增场景类型需在 `src/runtime/player.js` 的 `SCENE_RENDERERS` 注册渲染器，并在 `src/lib/validate.mjs` 的 `SUPPORTED_SCENES` 放行。
- `array` 场景节点用 `{ id, value, index, cell: true }` 声明，`index` 会渲染为下标徽标；state 可选 `map: { title, entries: [{ key, value, state? }] }` 在舞台底部渲染哈希表面板（`state` 支持 `hit` / `fresh`）。
- `binary-tree` 场景节点用 `{ id, value }` 声明，state 中用 `x` / `y` 定位；节点渲染为圆形，边从父节点底部连到子节点顶部。水平位置建议按中序排名计算，避免左右子树互相遮挡。
- 节点坐标使用舞台百分比（`x`、`y`）。可用状态类：`idle`、`active`、`ahead`、`done`、`new-head`、`ghost`、`is-hidden`，可组合（如 `done active`）。
- 指针配色类：`prev`、`curr`、`next`、`head`、`newhead`、`slow`、`fast`、`left`、`right`。新增指针类需在 `src/styles/problem.css` 添加 `.ptr.p-<cls>` 配色。
- 多行布局用 `scene.rowLabels`，配色类为 `origin-label` / `new-label`。
- 节点数量多、连线拥挤时可用 `scene.nodeSize` 覆盖节点直径（CSS 长度字符串，如 `clamp(34px, 3.3vw, 48px)`）。
- 多用例通过解法层 `cases` 声明，切换用例会重建场景并从第 1 步开始；代码与解法信息保持不变。
- 动画与代码高亮共用同一份 `states`，不要另建步骤数据。

## 工作流

- 修改题目数据后只运行 `npm run validate && npm run build` 即可。
- 不需要截图或浏览器检查动画，避免浪费 token。
- 完成题目新增或修改并通过校验后，直接提交到当前分支，不需要再询问用户。
