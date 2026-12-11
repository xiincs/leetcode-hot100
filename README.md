# LeetCode Hot 100 · 交互动画题解

用同一套浅色 LeetCode 风格模板，批量生成 Hot 100 的静态题解页。每页左侧是分步动画，右侧是完整 Java 代码，动画与代码行高亮共用同一份步骤数据。

当前已接入：`141. 环形链表`、`206. 反转链表`。首页会随 `src/content` 自动生成题目卡片。

## 技术选择

- **原生 HTML / CSS / JavaScript**，不引入前端框架。
- **Node.js 构建**：把共享样式、播放器和题目数据组装成静态页面。
- 生成结果可以直接打开、静态托管，也可以通过本地预览服务查看。
- 动画默认**不自动播放**，由读者点击「播放」或「下一步」。
- 页面切换使用轻量淡入淡出过渡，并遵循 `prefers-reduced-motion`。

## 快速开始

```bash
npm run build      # 生成 dist/
npm run dev        # 构建并启动本地预览
npm run validate   # 只校验 content 数据
```

打开 `dist/index.html`，或访问预览服务输出的地址。

## 目录

```text
src/
  content/                题目数据与动画步骤
  runtime/player.js       浏览器播放器、代码高亮、链表渲染器
  runtime/transitions.js  页面切换过渡，兼容本地文件打开
  styles/                 problem.css / index.css
  templates/              问题页与首页 HTML 模板
  lib/validate.mjs        内容 schema 与引用校验
scripts/
  build.mjs               读取 content、生成 dist
  serve.mjs               本地静态预览
  content.mjs             加载与校验所有内容
  validate.mjs            命令行校验入口
public/                   静态资源（LeetCode logo）
dist/                     构建产物
```

## 内容模型

一道题是一个 ES module，默认导出如下结构：

```js
export default {
  id: 206,
  slug: 'reverse-linked-list',
  title: '反转链表',
  englishTitle: 'Reverse Linked List',
  difficulty: '简单',
  tags: ['链表', '递归'],
  example: {
    input: '1 → 2 → 3 → 4 → 5',
    output: '5 → 4 → 3 → 2 → 1'
  },
  solutions: [
    {
      id: 'iterative',
      num: '01',
      tabLabel: '原地反转',
      tabSmall: 'prev',
      title: '利用 prev 原地反转',
      sub: '双指针迭代 / 原地修改 next',
      file: '方法一 / prev',
      time: 'O(n)',
      space: 'O(1)',
      idea: '先保存 next，再反转指针，prev / curr 后移。',
      speed: 900,
      legend: [
        { kind: 'fwd', label: '原始 next' },
        { kind: 'rev', label: '已反转' }
      ],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'n1', value: 1 },
          { id: 'n2', value: 2 }
        ],
        rowLabels: []
      },
      code: [
        'class Solution {',
        '    // ...'
      ],
      states: [
        {
          nodes: {
            n1: { x: 25, y: 58, state: 'active' },
            n2: { x: 38, y: 58, state: 'idle' }
          },
          edges: [{ from: 'n1', to: 'n2', kind: 'fwd' }],
          pointers: [
            { key: 'curr', text: 'curr = 1', cls: 'curr', node: 'n1' }
          ],
          frames: [],
          hud: { label: '已反转', value: '0 / 5' },
          line: [3, 4],
          explain: '初始化：<code>prev = null</code>，<code>curr = head</code>。'
        }
      ]
    }
  ]
};
```

`states` 是唯一的动画时间线。`line` 引用 `code` 中的 1-based 行号，`explain` 支持少量可信 HTML（例如 `<code>`）。

## 链表场景

当前渲染器 `linked-list` 支持：

- 节点：`value`、`ghost`、位置 `x/y`、状态类（`active`、`done`、`ahead`、`new-head` 等）
- 边：`fwd`、`rev`、`built`
- 指针标签：绑定节点或使用 `unboundX` / `yPct` 定位
- 递归调用栈：`frames`
- 顶部图例：`solution.legend`
- 行内辅助文字：`hud`
- 页内行标签：`scene.rowLabels`

新增其他题型时，在 `src/runtime/player.js` 的 `SCENE_RENDERERS` 中注册新渲染器，并在 `src/lib/validate.mjs` 的 `SUPPORTED_SCENES` 中放行。

## 批量生产建议

1. 先把一类题目的视觉原语做稳定：数组、双指针、链表、树、网格、栈队列、DP 表。
2. 每题只写内容数据和必要的新原语，不复制页面壳。
3. 内容必须通过 `npm run validate`，再执行构建。
4. 构建后用目标分辨率截图检查：页面无滚动、代码不被截断、动画步骤引用有效。
5. 下一批优先覆盖：哈希、双指针、滑动窗口、二叉树、网格 BFS、DP。

## 视觉与资源

- 字体：非代码 UI 使用 `Inter + 思源黑体`，代码与行内代码使用 `Consolas`。
- Logo 来自 LeetCode 官方静态资源，已下载到 `public/leetcode-logo.png`。
- 题目页锁定视口高度，正文不出现页面滚动。
