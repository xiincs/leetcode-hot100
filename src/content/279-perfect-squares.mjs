const CASES = [
  { label: '示例 1', n: 12, output: '3' },
  { label: '示例 2', n: 13, output: '2' },
  { label: '本身是平方数', n: 4, output: '1' },
  { label: '需要四个', n: 7, output: '4' }
];

const CODE_DP = [
  'class Solution {',
  '    public int numSquares(int n) {',
  '        int[] dp = new int[n + 1];',
  '        Arrays.fill(dp, Integer.MAX_VALUE);',
  '        dp[0] = 0;',
  '        for (int i = 1; i <= n; i++) {',
  '            for (int j = 1; j * j <= i; j++) {',
  '                dp[i] = Math.min(dp[i], dp[i - j * j] + 1);',
  '            }',
  '        }',
  '        return dp[n];',
  '    }',
  '}'
];

const CODE_BFS = [
  'class Solution {',
  '    public int numSquares(int n) {',
  '        boolean[] visited = new boolean[n + 1];',
  '        Queue<Integer> queue = new LinkedList<>();',
  '        queue.offer(n);',
  '        visited[n] = true;',
  '        int steps = 0;',
  '        while (!queue.isEmpty()) {',
  '            int size = queue.size();',
  '            steps++;',
  '            for (int k = 0; k < size; k++) {',
  '                int x = queue.poll();',
  '                for (int j = 1; j * j <= x; j++) {',
  '                    int next = x - j * j;',
  '                    if (next == 0) {',
  '                        return steps;',
  '                    }',
  '                    if (!visited[next]) {',
  '                        visited[next] = true;',
  '                        queue.offer(next);',
  '                    }',
  '                }',
  '            }',
  '        }',
  '        return 0;',
  '    }',
  '}'
];

function inputText(item) {
  return 'n = ' + item.n;
}

function layoutFor(n) {
  const count = n + 1;
  const pos = [];
  const rows = [];

  if (count <= 6) {
    const step = count === 1 ? 0 : Math.min(12, 56 / (count - 1));
    const start = 50 - step * (count - 1) / 2;
    for (let k = 0; k < count; k++) pos.push({ x: start + step * k, y: 46 });
    rows.push({ startIndex: 0, count: count, y: 46 });
    return { pos: pos, rows: rows };
  }

  const first = Math.ceil(count / 2);
  const second = count - first;
  const step = 10.5;
  const specs = [
    { startIndex: 0, count: first, y: 33 },
    { startIndex: first, count: second, y: 60 }
  ];
  specs.forEach(function (row) {
    const width = step * (row.count - 1);
    const start = 50 - width / 2;
    for (let k = 0; k < row.count; k++) pos.push({ x: start + step * k, y: row.y });
    rows.push(row);
  });
  return { pos: pos, rows: rows };
}

function makeScene(item) {
  const layout = layoutFor(item.n);
  const nodes = [];
  for (let k = 0; k <= item.n; k++) {
    nodes.push({ id: 'a' + k, value: k, cell: true });
  }
  const rowLabels = [];
  if (layout.rows.length > 1) {
    layout.rows.forEach(function (row, index) {
      rowLabels.push({
        text: '数字 ' + row.startIndex + ' – ' + (row.startIndex + row.count - 1),
        top: row.y,
        cls: index === 0 ? 'origin-label' : 'new-label'
      });
    });
  }
  return { type: 'array', nodes: nodes, rowLabels: rowLabels };
}

function createBoard(n) {
  const layout = layoutFor(n);

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 0; k <= n; k++) {
      nodes['a' + k] = { x: layout.pos[k].x, y: layout.pos[k].y, state: classes[k] || 'idle' };
    }
    return nodes;
  }

  function push(states, opts) {
    states.push({
      nodes: makeNodes(opts.classes),
      edges: [],
      pointers: opts.pointers || [],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: opts.map
    });
  }

  return { n: n, push: push };
}

function makeMap(dp, inf, hitIndex, freshIndex) {
  const entries = [];
  for (let k = 0; k < dp.length; k++) {
    const entry = { key: 'dp[' + k + ']', value: dp[k] === inf ? '∞' : String(dp[k]) };
    if (hitIndex === k) entry.state = 'hit';
    else if (freshIndex === k) entry.state = 'fresh';
    entries.push(entry);
  }
  return { title: 'dp 数组（数字 → 最少完全平方数）', entries: entries };
}

function pointerAt(key, text, cls, index) {
  return { key: key, text: text, cls: cls, node: 'a' + index };
}

/* ───────────────── 方法一：动态规划 ───────────────── */

function buildDp(item) {
  const n = item.n;
  const inf = n + 1;
  const dp = new Array(n + 1).fill(inf);
  const board = createBoard(n);
  const states = [];

  board.push(states, {
    classes: {},
    hud: { label: 'dp 初值', value: '全部 = ∞' },
    line: [3, 4],
    map: makeMap(dp, inf, null, null),
    explain: '创建 <code>dp</code> 数组，<code>dp[i]</code> 表示和为 i 的最少完全平方数个数。' +
      '先把全部位置初始化为 ∞（图中记作 ∞，代码里是 Integer.MAX_VALUE）。'
  });

  dp[0] = 0;
  board.push(states, {
    classes: { 0: 'done new-head' },
    hud: { label: 'dp[0]', value: '0' },
    line: [5],
    map: makeMap(dp, inf, null, 0),
    explain: '<code>dp[0] = 0</code>：和为 0 不需要任何完全平方数，这是递推的起点。'
  });

  for (let i = 1; i <= n; i++) {
    const jMax = Math.floor(Math.sqrt(i));

    for (let j = 1; j <= jMax; j++) {
      const sq = j * j;
      const source = i - sq;
      const base = dp[source];
      const candidate = base + 1;
      const old = dp[i];
      const improved = candidate < old;
      if (improved) dp[i] = candidate;

      const isLast = j === jMax;
      const classes = {};
      for (let k = 0; k < i; k++) classes[k] = 'done';
      classes[source] = 'active';
      classes[i] = isLast ? 'done new-head' : 'new-head';

      const tail = isLast
        ? ' 所有平方数尝试完毕，<code>dp[' + i + '] = ' + dp[i] + '</code> 确定。'
        : '';

      board.push(states, {
        classes: classes,
        pointers: [
          pointerAt('i', 'i = ' + i, 'curr', i),
          pointerAt('src', 'i - ' + sq + ' = ' + source, 'left', source)
        ],
        hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
        line: [7, 8],
        map: makeMap(dp, inf, source, i),
        explain: 'j = ' + j + '（j² = ' + sq + '）：候选 <code>dp[' + source + '] + 1 = ' +
          base + ' + 1 = ' + candidate + '</code>' + (improved
            ? '，比当前值 ' + (old === inf ? '∞' : old) + ' 更小，更新 <code>dp[' + i + '] = ' + candidate + '</code>。'
            : '，不小于当前值 ' + old + '，保持不变。') + tail
      });
    }
  }

  const finalClasses = {};
  for (let k = 0; k <= n; k++) finalClasses[k] = 'done';
  finalClasses[n] = 'done new-head';

  board.push(states, {
    classes: finalClasses,
    hud: { label: '答案', value: String(dp[n]) },
    line: [11],
    map: makeMap(dp, inf, null, n),
    explain: '返回 <code>dp[' + n + '] = ' + dp[n] + '</code>：和为 ' + n +
      ' 的完全平方数最少需要 ' + dp[n] + ' 个。'
  });

  return states;
}

/* ───────────────── 方法二：BFS 最短路径 ───────────────── */

function buildBfs(item) {
  const n = item.n;
  const layout = layoutFor(n);
  const states = [];
  const visited = new Set();
  const inQueue = new Set();
  const queue = [];
  let seq = 1;
  let current = null;
  let fresh = null;
  let found = false;

  function classFor(k) {
    if (found && k === 0) return 'done new-head';
    if (current === k) return 'active';
    if (fresh === k) return 'new-head';
    if (inQueue.has(k)) return 'ahead';
    if (visited.has(k)) return 'done';
    return 'idle';
  }

  function makeNodes() {
    const nodes = {};
    for (let k = 0; k <= n; k++) {
      nodes['a' + k] = { x: layout.pos[k].x, y: layout.pos[k].y, state: classFor(k) };
    }
    return nodes;
  }

  function makeFrames(activeFront) {
    return queue.map(function (entry, index) {
      return {
        key: entry.key,
        name: String(entry.value),
        sub: '第 ' + entry.layer + ' 层',
        status: activeFront && index === 0 ? 'active' : 'waiting'
      };
    });
  }

  function makePointers(x, next) {
    const out = [];
    if (x != null) out.push({ key: 'x', text: 'x = ' + x, cls: 'curr', node: 'a' + x });
    if (next != null) out.push({ key: 'next', text: 'next = ' + next, cls: 'next', node: 'a' + next });
    return out;
  }

  function push(opts) {
    current = opts.current == null ? null : opts.current;
    fresh = opts.fresh == null ? null : opts.fresh;
    if (opts.found) found = true;
    states.push({
      nodes: makeNodes(),
      edges: [],
      pointers: makePointers(current, opts.next),
      frames: makeFrames(!!opts.activeFront),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  visited.add(n);
  inQueue.add(n);
  queue.push({ value: n, layer: 1, key: 'q0' });

  push({
    current: n,
    next: null,
    activeFront: true,
    hud: { label: 'steps', value: '0 · 队列 1' },
    line: [3, 4, 5, 6, 7],
    explain: '初始化：<code>visited[' + n + '] = true</code>，从 n = ' + n +
      ' 开始 BFS。每减去一个完全平方数就走向一个邻居，第一次到达 0 的层数就是最少数量。'
  });

  let steps = 0;

  while (queue.length) {
    const size = queue.length;
    steps++;

    push({
      current: null,
      next: null,
      activeFront: true,
      hud: { label: 'steps', value: steps + ' · 队列 ' + size },
      line: [8, 9, 10],
      explain: '开始第 ' + steps + ' 层：队列中有 ' + size +
        ' 个数字，逐个出队，减去平方数生成下一层候选。'
    });

    for (let k = 0; k < size; k++) {
      const entry = queue.shift();
      const x = entry.value;
      inQueue.delete(x);
      const jMax = Math.floor(Math.sqrt(x));

      for (let j = 1; j <= jMax; j++) {
        const sq = j * j;
        const next = x - sq;
        const first = j === 1;

        if (next === 0) {
          push({
            current: x,
            next: 0,
            fresh: 0,
            found: true,
            activeFront: false,
            hud: { label: '到达 0', value: 'steps = ' + steps },
            line: first ? [12, 13, 14, 15, 16] : [13, 14, 15, 16],
            explain: '从 <code>' + x + '</code> 减去 <code>' + sq + '</code> 得到 0：' +
              '经过 ' + steps + ' 次减法到达目标，BFS 保证这是最少的完全平方数个数。'
          });

          queue.length = 0;
          inQueue.clear();

          push({
            current: null,
            next: null,
            found: true,
            activeFront: false,
            hud: { label: '答案', value: String(steps) },
            line: [16],
            explain: '返回 <code>' + steps + '</code>：和为 ' + n +
              ' 的完全平方数最少需要 ' + steps + ' 个。'
          });

          return states;
        }

        if (visited.has(next)) {
          push({
            current: x,
            next: next,
            activeFront: false,
            hud: { label: 'next', value: x + ' - ' + sq + ' = ' + next },
            line: first ? [12, 13, 14, 18] : [13, 14, 18],
            explain: '从 <code>' + x + '</code> 减去 <code>' + sq + '</code> 得到 ' + next +
              '，它已经访问过，跳过，避免重复入队。'
          });
        } else {
          visited.add(next);
          inQueue.add(next);
          queue.push({ value: next, layer: steps + 1, key: 'q' + (seq++) });

          push({
            current: x,
            next: next,
            fresh: next,
            activeFront: false,
            hud: { label: 'next', value: x + ' - ' + sq + ' = ' + next },
            line: first ? [12, 13, 14, 18, 19, 20] : [13, 14, 18, 19, 20],
            explain: '从 <code>' + x + '</code> 减去 <code>' + sq + '</code> 得到 ' + next +
              '，第一次访问：标记 <code>visited</code> 并入队，留到第 ' + (steps + 1) + ' 层处理。'
          });
        }
      }
    }
  }

  push({
    current: null,
    next: null,
    hud: { label: '答案', value: '0' },
    line: [25],
    explain: '队列为空仍未到达 0，按题意不会发生。'
  });

  return states;
}

function makeDpCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildDp(item)
  };
}

function makeBfsCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildBfs(item)
  };
}

export default {
  id: 279,
  slug: 'perfect-squares',
  title: '完全平方数',
  englishTitle: 'Perfect Squares',
  difficulty: '中等',
  tags: ['动态规划', '广度优先搜索', '完全背包', '数学'],
  example: {
    input: 'n = 12',
    output: '3'
  },
  solutions: [
    {
      id: 'dp',
      num: '01',
      tabLabel: '动态规划',
      tabSmall: '完全背包',
      title: '完全背包式动态规划',
      sub: 'dp[i] = min(dp[i - j²] + 1)',
      file: '方法一 / DP',
      time: 'O(n√n)',
      space: 'O(n)',
      idea: 'dp[i] 表示和为 i 的最少完全平方数个数。对每个 i，枚举所有 j² ≤ i，用 dp[i - j²] + 1 更新最小值。',
      speed: 780,
      legend: [
        { kind: 'chip fresh', label: '前置 dp[i - j²]' },
        { kind: 'chip match', label: '当前 dp[i]' },
        { kind: 'chip done', label: '已确定' }
      ],
      code: CODE_DP,
      cases: CASES.map(makeDpCase)
    },
    {
      id: 'bfs',
      num: '02',
      tabLabel: 'BFS',
      tabSmall: '最短路径',
      title: 'BFS 求最少减法次数',
      sub: '数字是节点 / 减去平方数是边',
      file: '方法二 / BFS',
      time: 'O(n√n)',
      space: 'O(n)',
      idea: '把每个数字看成一个节点，减去一个完全平方数就是一条边；从 n 出发做 BFS，第一次到达 0 的层数就是最少数量。',
      speed: 820,
      legend: [
        { kind: 'chip fresh', label: '当前 x' },
        { kind: 'chip ahead', label: '队列中' },
        { kind: 'chip done', label: '已访问' },
        { kind: 'chip match', label: '新入队 / 目标 0' }
      ],
      code: CODE_BFS,
      cases: CASES.map(makeBfsCase)
    }
  ]
};
