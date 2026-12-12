const TOP_RESERVE = 18;
const BASELINE = 74;

const CASES = [
  { label: '示例 1', heights: [2, 1, 5, 6, 2, 3], output: '10' },
  { label: '示例 2', heights: [2, 4], output: '4' },
  { label: '递增序列', heights: [1, 2, 3, 4, 5], output: '9' }
];

const CODE_STACK = [
  'class Solution {',
  '    public int largestRectangleArea(int[] heights) {',
  '        int n = heights.length;',
  '        Deque<Integer> stack = new ArrayDeque<>();',
  '        int max = 0;',
  '        for (int i = 0; i <= n; i++) {',
  '            int h = i == n ? 0 : heights[i];',
  '            while (!stack.isEmpty() && heights[stack.peek()] > h) {',
  '                int height = heights[stack.pop()];',
  '                int left = stack.isEmpty() ? -1 : stack.peek();',
  '                int width = i - left - 1;',
  '                max = Math.max(max, height * width);',
  '            }',
  '            if (i < n) {',
  '                stack.push(i);',
  '            }',
  '        }',
  '        return max;',
  '    }',
  '}'
];

const CODE_BRUTE = [
  'class Solution {',
  '    public int largestRectangleArea(int[] heights) {',
  '        int n = heights.length;',
  '        int max = 0;',
  '        for (int i = 0; i < n; i++) {',
  '            int left = i;',
  '            int right = i;',
  '            while (left - 1 >= 0 && heights[left - 1] >= heights[i]) {',
  '                left--;',
  '            }',
  '            while (right + 1 < n && heights[right + 1] >= heights[i]) {',
  '                right++;',
  '            }',
  '            int width = right - left + 1;',
  '            int area = heights[i] * width;',
  '            max = Math.max(max, area);',
  '        }',
  '        return max;',
  '    }',
  '}'
];

function xsFor(count) {
  if (count <= 1) return [50];
  const start = 12;
  const end = 88;
  const step = (end - start) / (count - 1);
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(start + step * i);
  return xs;
}

function barWidthFor(count) {
  if (count <= 1) return 18;
  const step = 76 / (count - 1);
  return Math.min(14, step * 0.82);
}

function inputText(item) {
  return 'heights = [' + item.heights.join(',') + ']';
}

function makeScene(item) {
  return {
    type: 'bars',
    baseline: BASELINE,
    topReserve: TOP_RESERVE,
    barWidth: barWidthFor(item.heights.length),
    nodes: item.heights.map(function (value, index) {
      return { id: 'b' + index, value: value, index: index };
    }),
    rowLabels: []
  };
}

/* ───────────────── 方法一：单调栈 ───────────────── */

function buildStack(item) {
  const heights = item.heights;
  const n = heights.length;
  const xs = xsFor(n);
  const states = [];
  const stack = [];
  let max = 0;
  let best = null;

  function makeNodes(active, popped) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      let state = 'idle';
      if (stack.indexOf(k) !== -1) state = 'ahead';
      if (popped != null && k === popped) state = 'new-head';
      if (active != null && k === active) state = 'active';
      nodes['b' + k] = { x: xs[k], y: 0, state: state };
    }
    return nodes;
  }

  function ptrI(i) {
    if (i == null || i >= n) {
      return { key: 'i', text: 'i = ' + n, cls: 'curr', node: null, unboundX: 94, yPct: BASELINE };
    }
    return { key: 'i', text: 'i = ' + i, cls: 'curr', node: 'b' + i };
  }

  function ptrLeft(left) {
    if (left == null || left < 0) {
      return { key: 'left', text: '左边界 = -1', cls: 'left', node: null, unboundX: 4, yPct: BASELINE };
    }
    return { key: 'left', text: '左边界 = ' + left, cls: 'left', node: 'b' + left };
  }

  function mapData(freshIndex, hitIndex) {
    const entries = stack.map(function (index) {
      const entry = { key: '下标 ' + index, value: '高 ' + heights[index] };
      if (freshIndex != null && index === freshIndex) entry.state = 'fresh';
      else if (hitIndex != null && index === hitIndex) entry.state = 'hit';
      return entry;
    });
    return { title: '单调栈（底 → 顶，柱高递增）', entries: entries };
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.active, options.popped),
      edges: [],
      pointers: options.pointers,
      frames: [],
      hud: options.hud || { label: '最大面积', value: String(max) },
      line: options.line,
      explain: options.explain,
      map: options.map
    });
  }

  push({
    active: 0,
    pointers: [ptrI(0)],
    line: [3, 4, 5],
    map: mapData(null, null),
    explain: '初始化：<code>stack</code> 存下标（从栈底到栈顶柱高递增，相等也保留），<code>max</code> 记录当前最大面积。'
  });

  for (let i = 0; i <= n; i++) {
    const curH = i < n ? heights[i] : 0;

    push({
      active: i < n ? i : null,
      pointers: [ptrI(i)],
      line: [6, 7],
      map: mapData(null, null),
      explain: i < n
        ? 'i = ' + i + '：当前柱高 <code>h = ' + curH + '</code>。如果它比栈顶柱子矮，栈顶柱子向右就扩不动了，需要出栈结算。'
        : 'i = ' + n + '：用虚拟柱高 <code>0</code> 收尾，让还留在栈里的柱子全部出栈结算。'
    });

    while (stack.length && heights[stack[stack.length - 1]] > curH) {
      const popped = stack.pop();
      const height = heights[popped];
      const left = stack.length ? stack[stack.length - 1] : -1;
      const width = i - left - 1;
      const area = height * width;
      const improved = area > max;
      if (improved) {
        max = area;
        best = { start: left + 1, end: i - 1, bar: popped, height: height, width: width, area: area };
      }

      push({
        active: i < n ? i : null,
        popped: popped,
        pointers: [ptrI(i), ptrLeft(left)],
        line: [9, 10, 11, 12],
        hud: { label: improved ? '刷新最大面积' : '最大面积', value: String(max) },
        map: mapData(null, left >= 0 ? left : null),
        explain: '弹出下标 ' + popped + '：高度 <code>' + height + '</code>，左边界是 ' +
          (left < 0 ? '<code>-1</code>' : '下标 ' + left) +
          '，宽度 = ' + i + ' - (' + left + ') - 1 = <code>' + width + '</code>，面积 = ' +
          height + ' × ' + width + ' = <code>' + area + '</code>' +
          (improved ? '，刷新 <code>max</code>。' : '，没有超过当前最大值。')
      });
    }

    if (i < n) {
      stack.push(i);
      push({
        active: i,
        pointers: [ptrI(i)],
        line: [14, 15],
        map: mapData(i, null),
        explain: '当前柱高 ' + curH + ' 不小于栈顶柱高，把下标 ' + i + ' 压入栈顶；它还在等待右边出现更矮的柱子来确定右边界。'
      });
    }
  }

  const finalNodes = makeNodes(null, null);
  if (best) {
    for (let k = best.start; k <= best.end; k++) {
      finalNodes['b' + k].state = 'done';
    }
    finalNodes['b' + best.bar].state = 'done new-head';
  }
  const leftover = stack.length;

  states.push({
    nodes: finalNodes,
    edges: [],
    pointers: [],
    frames: [],
    hud: { label: '答案', value: String(max) },
    line: [18],
    explain: best
      ? '栈已清空。最大矩形由下标 ' + best.bar + ' 的柱子确定：高 <code>' + best.height +
        '</code> × 宽 <code>' + best.width + '</code> = <code>' + best.area + '</code>' +
        (leftover ? '（栈中剩余 ' + leftover + ' 根高度为 0 的柱子，面积为 0）。' : '。')
      : '所有柱子高度为 0，不存在正面积矩形，返回 <code>0</code>。',
    map: mapData(null, null)
  });

  return states;
}

/* ───────────────── 方法二：枚举柱子向两边扩展 ───────────────── */

function buildBrute(item) {
  const heights = item.heights;
  const n = heights.length;
  const xs = xsFor(n);
  const states = [];
  const areas = new Array(n).fill(null);
  let max = 0;
  let best = null;

  function makeNodes(active, left, right) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      let state = 'idle';
      if (best && k >= best.start && k <= best.end) state = 'done';
      if (left != null && k >= left && k <= right) state = 'ahead';
      if (active != null && k === active) state = 'active';
      nodes['b' + k] = { x: xs[k], y: 0, state: state };
    }
    return nodes;
  }

  function ptrs(left, right) {
    return [
      { key: 'left', text: 'left = ' + left, cls: 'left', node: 'b' + left },
      { key: 'right', text: 'right = ' + right, cls: 'right', node: 'b' + right }
    ];
  }

  function mapData(freshIndex) {
    const entries = [];
    for (let k = 0; k < n; k++) {
      if (areas[k] == null) continue;
      const entry = { key: 'i=' + k, value: '面积 ' + areas[k] };
      if (freshIndex != null && freshIndex === k) entry.state = 'fresh';
      else if (best && best.bar === k) entry.state = 'hit';
      entries.push(entry);
    }
    return { title: '各柱子向两边扩展得到的面积', entries: entries };
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.active, options.left, options.right),
      edges: [],
      pointers: options.pointers,
      frames: [],
      hud: options.hud || { label: '最大面积', value: String(max) },
      line: options.line,
      explain: options.explain,
      map: options.map
    });
  }

  push({
    active: 0,
    left: 0,
    right: 0,
    pointers: ptrs(0, 0),
    line: [3, 4],
    map: mapData(null),
    explain: '初始化：<code>max = 0</code>。接下来把每根柱子当作矩形高度，向左右扩到第一根更矮的柱子为止。'
  });

  for (let i = 0; i < n; i++) {
    let left = i;
    let right = i;

    push({
      active: i,
      left: left,
      right: right,
      pointers: ptrs(left, right),
      line: [5, 6, 7],
      map: mapData(null),
      explain: 'i = ' + i + '：以柱高 <code>' + heights[i] + '</code> 为矩形高度，左右边界都从下标 ' + i + ' 开始。'
    });

    while (true) {
      let moved = false;

      if (left - 1 >= 0 && heights[left - 1] >= heights[i]) {
        left--;
        moved = true;
        push({
          active: i,
          left: left,
          right: right,
          pointers: ptrs(left, right),
          line: [8, 9],
          map: mapData(null),
          explain: '左侧下标 ' + left + ' 的柱高 ' + heights[left] + ' ≥ ' + heights[i] +
            '，矩形可以向左扩一格，<code>left = ' + left + '</code>。'
        });
      }

      if (right + 1 < n && heights[right + 1] >= heights[i]) {
        right++;
        moved = true;
        push({
          active: i,
          left: left,
          right: right,
          pointers: ptrs(left, right),
          line: [11, 12],
          map: mapData(null),
          explain: '右侧下标 ' + right + ' 的柱高 ' + heights[right] + ' ≥ ' + heights[i] +
            '，矩形可以向右扩一格，<code>right = ' + right + '</code>。'
        });
      }

      if (!moved) break;
    }

    const width = right - left + 1;
    const area = heights[i] * width;
    areas[i] = area;
    const improved = area > max;
    if (improved) {
      max = area;
      best = { start: left, end: right, bar: i, width: width, area: area };
    }

    push({
      active: i,
      left: left,
      right: right,
      pointers: ptrs(left, right),
      line: [14, 15, 16],
      hud: { label: improved ? '刷新最大面积' : '最大面积', value: String(max) },
      map: mapData(i),
      explain: '两边都遇到比 ' + heights[i] + ' 矮的柱子：宽度 = ' + right + ' - ' + left +
        ' + 1 = <code>' + width + '</code>，面积 = ' + heights[i] + ' × ' + width +
        ' = <code>' + area + '</code>' +
        (improved ? '，刷新 <code>max</code>。' : '，没有超过当前最大值。')
    });
  }

  const finalNodes = makeNodes(null, null, null);
  if (best) finalNodes['b' + best.bar].state = 'done new-head';

  states.push({
    nodes: finalNodes,
    edges: [],
    pointers: [],
    frames: [],
    hud: { label: '答案', value: String(max) },
    line: [18],
    explain: best
      ? '所有柱子都枚举完毕。最大矩形由下标 ' + best.bar + ' 的柱子确定：高 <code>' +
        heights[best.bar] + '</code> × 宽 <code>' + best.width + '</code> = <code>' + best.area + '</code>。'
      : '所有柱子高度为 0，最大面积为 <code>0</code>。'
  });

  return states;
}

function makeStackCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildStack(item)
  };
}

function makeBruteCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildBrute(item)
  };
}

export default {
  id: 84,
  slug: 'largest-rectangle-in-histogram',
  title: '柱状图中最大的矩形',
  englishTitle: 'Largest Rectangle in Histogram',
  difficulty: '困难',
  tags: ['栈', '数组', '单调栈'],
  example: {
    input: 'heights = [2,1,5,6,2,3]',
    output: '10'
  },
  solutions: [
    {
      id: 'monotonic-stack',
      num: '01',
      tabLabel: '单调栈',
      tabSmall: 'O(n)',
      title: '单调栈一次扫描',
      sub: '栈内柱高递增 / 出栈时结算面积',
      file: '方法一 / monotonic stack',
      time: 'O(n)',
      space: 'O(n)',
      idea: '栈里保存还没遇到更矮右边界的下标；出栈时用当前下标与新栈顶下标夹出宽度，高度取被弹出柱子的高度。',
      speed: 950,
      legend: [
        { kind: 'chip fresh', label: '当前柱子' },
        { kind: 'chip ahead', label: '栈中待结算' },
        { kind: 'chip match', label: '出栈结算' },
        { kind: 'chip done', label: '最终矩形范围' }
      ],
      code: CODE_STACK,
      cases: CASES.map(makeStackCase)
    },
    {
      id: 'expand-around-bar',
      num: '02',
      tabLabel: '暴力扩展',
      tabSmall: 'O(n²)',
      title: '枚举柱子向两边扩展',
      sub: '固定矩形高度 / 扩到两边第一根更矮的柱子',
      file: '方法二 / expand',
      time: 'O(n²)',
      space: 'O(1)',
      idea: '对每根柱子，向左右扩展到第一根比它矮的柱子，得到以它为高度的最大宽度，再乘高度更新答案。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '当前柱子' },
        { kind: 'chip ahead', label: '当前矩形范围' },
        { kind: 'chip done', label: '已知最优范围' },
        { kind: 'chip match', label: '最优柱子' }
      ],
      code: CODE_BRUTE,
      cases: CASES.map(makeBruteCase)
    }
  ]
};
