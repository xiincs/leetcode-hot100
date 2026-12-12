# LeetCode Hot 100 · 交互动画题解

用统一模板生成 LeetCode Hot 100 的静态题解页：左侧分步动画，右侧完整 Java 代码，动画与代码行高亮共用同一份步骤数据。

## 特点

- 原生 HTML / CSS / JavaScript，无前端框架
- Node.js 构建，输出可直接部署的静态站点
- 动画默认不自动播放，可手动播放或逐步执行
- 页面切换轻量过渡，遵循 `prefers-reduced-motion`
- 题目内容与页面壳分离，新增题目只需编写数据

## 快速开始

需要 Node.js 20+。

```bash
npm run build      # 生成 dist/
npm run dev        # 构建并启动本地预览
npm run validate   # 只校验题目数据
```

构建完成后可直接打开 `dist/index.html`，或使用 `npm run preview` 启动静态服务。

## 目录结构

```text
src/
  content/    题目数据与动画步骤
  runtime/    播放器、代码高亮、场景渲染与页面过渡
  styles/     页面样式
  templates/  首页与题目页模板
  lib/        内容校验
scripts/      构建、预览与校验脚本
public/       静态资源
```

`dist/` 为构建产物，不纳入版本库。

## 内容模型

每道题是一个 ES module，默认导出题目元信息、解法、代码与动画状态：

```js
export default {
  id: 206,
  slug: 'reverse-linked-list',
  title: '反转链表',
  difficulty: '简单',
  tags: ['链表'],
  solutions: [{
    id: 'iterative',
    title: '原地反转',
    time: 'O(n)',
    space: 'O(1)',
    code: ['class Solution {', '    // ...', '}'],
    states: [{
      nodes: { n1: { x: 25, y: 58, state: 'active' } },
      edges: [],
      pointers: [],
      line: [3],
      explain: '初始化指针。'
    }]
  }]
};
```

`states` 是唯一的动画时间线，`line` 引用 `code` 中的 1-based 行号。

同一解法可以提供多个用例，用 `cases` 替代解法层的 `scene` + `states`：

```js
cases: [{
  label: '偶数长度',
  input: '1 → 2 → 3 → 3 → 2 → 1',
  output: 'true',
  scene: { /* ... */ },
  states: [ /* ... */ ]
}]
```

用例数大于 1 时，动画区会自动显示切换条；页头示例会跟随当前用例更新。

## 新增题目

1. 在 `src/content/` 新建 `<id>-<slug>.mjs` 并编写内容数据。
2. 运行 `npm run validate` 校验。
3. 运行 `npm run build` 生成页面。

新增场景类型时，在 `src/runtime/player.js` 注册渲染器，并在 `src/lib/validate.mjs` 放行对应场景。
