const Y = 46;

const CASES = [
  { label: '示例 1', n: 2, output: '2' },
  { label: '示例 2', n: 3, output: '3' },
  { label: '进阶用例', n: 5, output: '8' }
];

const CODE_DP = [
  'class Solution {',
  '    public int climbStairs(int n) {',
  '        int[] dp = new int[n + 1];',
  '        dp[0] = 1;',
  '        dp[1] = 1;',
  '        for (int i = 2; i <= n; i++) {',
  '            dp[i] = dp[i - 1] + dp[i - 2];',
  '        }',
  '        return dp[n];',
  '    }',
  '}'
];

const CODE_ROLLING = [
  'class Solution {',
  '    public int climbStairs(int n) {',
  '        int p = 0, q = 0, r = 1;',
  '        for (int i = 1; i <= n; i++) {',
  '            p = q;',
  '            q = r;',
  '            r = p + q;',
  '        }',
  '        return r;',
  '    }',
  '}'
];

function xsFor(count) {
  if (count <= 1) return [50];
  const step = Math.min(9.5, 60 / (count - 1));
  const spread = step * (count - 1);
  const start = 50 - spread / 2;
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(start + step * i);
  return xs;
}

function dpTable(n) {
  const dp = [1, 1];
  for (let i = 2; i <= n; i++) dp.push(dp[i - 1] + dp[i - 2]);
  return dp;
}

function inputText(item) {
  return 'n = ' + item.n;
}

/* ───────────────── 方法一：dp 数组自底向上 ───────────────── */

function makeDpScene(item) {
  const nodes = [];
  for (let i = 0; i <= item.n; i++) {
    nodes.push({ id: 'd' + i, value: i, index: i, cell: true });
  }
  return { type: 'array', nodes: nodes };
}

function buildDp(item) {
  const n = item.n;
  const dp = dpTable(n);
  const xs = xsFor(n + 1);
  const states = [];

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 0; k <= n; k++) {
      nodes['d' + k] = { x: xs[k], y: Y, state: classes[k] || 'idle' };
    }
    return nodes;
  }

  function dpMap(visibleCount, hitIndexes, freshIndex) {
    const hit = Array.isArray(hitIndexes) ? hitIndexes : [];
    const entries = [];
    for (let k = 0; k <= visibleCount; k++) {
      const entry = { key: 'dp[' + k + ']', value: String(dp[k]) };
      if (hit.indexOf(k) !== -1) entry.state = 'hit';
      else if (freshIndex === k) entry.state = 'fresh';
      entries.push(entry);
    }
    return { title: 'dp 数组（下标 → 方法数）', entries: entries };
  }

  function push(opts) {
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

  push({
    classes: {},
    hud: { label: '目标', value: 'n = ' + n },
    line: [3],
    map: { title: 'dp 数组（下标 → 方法数）', entries: [] },
    explain: '创建长度 <code>n + 1</code> 的 dp 数组，<code>dp[i]</code> 表示爬到第 <code>i</code> 阶的方法数。先处理两个 base case。'
  });

  push({
    classes: { 0: 'active' },
    hud: { label: 'dp[0]', value: '1' },
    line: [4],
    map: dpMap(0, null, 0),
    explain: '<code>dp[0] = 1</code>：把“站在地面不出发”视为 1 种方案，作为递推的起点。'
  });

  push({
    classes: { 0: 'done', 1: 'active' },
    hud: { label: 'dp[1]', value: '1' },
    line: [5],
    map: dpMap(1, null, 1),
    explain: '<code>dp[1] = 1</code>：到第 1 阶只有“爬 1 阶”这一种走法。'
  });

  for (let i = 2; i <= n; i++) {
    const readClasses = {};
    for (let k = 0; k < i; k++) readClasses[k] = 'done';
    readClasses[i - 2] = 'ahead';
    readClasses[i - 1] = 'active';

    push({
      classes: readClasses,
      pointers: [
        { key: 'i2', text: 'i - 2 = ' + (i - 2), cls: 'left', node: 'd' + (i - 2) },
        { key: 'i1', text: 'i - 1 = ' + (i - 1), cls: 'right', node: 'd' + (i - 1) }
      ],
      hud: { label: 'dp[i-1] + dp[i-2]', value: dp[i - 1] + ' + ' + dp[i - 2] },
      line: [7],
      map: dpMap(i - 1, [i - 2, i - 1], null),
      explain: '要算第 ' + i + ' 阶，先把前两阶的方法数取出来：<code>dp[' + (i - 1) + '] = ' + dp[i - 1] +
        '</code>，<code>dp[' + (i - 2) + '] = ' + dp[i - 2] + '</code>。'
    });

    const writeClasses = {};
    for (let k = 0; k < i; k++) writeClasses[k] = 'done';
    writeClasses[i] = 'new-head';

    push({
      classes: writeClasses,
      pointers: [{ key: 'i', text: 'i = ' + i, cls: 'curr', node: 'd' + i }],
      hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
      line: [7],
      map: dpMap(i, null, i),
      explain: '<code>dp[' + i + '] = dp[' + (i - 1) + '] + dp[' + (i - 2) + '] = ' + dp[i - 1] + ' + ' +
        dp[i - 2] + ' = ' + dp[i] + '</code>：爬到第 ' + i + ' 阶共有 ' + dp[i] + ' 种方法。'
    });
  }

  const finalClasses = {};
  for (let k = 0; k < n; k++) finalClasses[k] = 'done';
  finalClasses[n] = 'done new-head';

  push({
    classes: finalClasses,
    hud: { label: '答案', value: String(dp[n]) },
    line: [9],
    map: dpMap(n, null, null),
    explain: '循环结束，返回 <code>dp[' + n + '] = ' + dp[n] + '</code>：爬到楼顶共有 ' + dp[n] + ' 种不同的方法。'
  });

  return states;
}

/* ───────────────── 方法二：三个变量滚动递推 ───────────────── */

function makeRollingScene(item) {
  const nodes = [];
  for (let i = 1; i <= item.n; i++) {
    nodes.push({ id: 's' + i, value: i, index: i, cell: true });
  }
  return { type: 'array', nodes: nodes };
}

function buildRolling(item) {
  const n = item.n;
  const xs = xsFor(n);
  const states = [];
  let p = 0;
  let q = 0;
  let r = 1;

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 1; k <= n; k++) {
      nodes['s' + k] = { x: xs[k - 1], y: Y, state: classes[k] || 'idle' };
    }
    return nodes;
  }

  function variablesMap(freshKeys, hitKeys) {
    const fresh = Array.isArray(freshKeys) ? freshKeys : [];
    const hit = Array.isArray(hitKeys) ? hitKeys : [];
    const entries = [
      { key: 'p', value: String(p) },
      { key: 'q', value: String(q) },
      { key: 'r', value: String(r) }
    ];
    entries.forEach(function (entry) {
      if (hit.indexOf(entry.key) !== -1) entry.state = 'hit';
      else if (fresh.indexOf(entry.key) !== -1) entry.state = 'fresh';
    });
    return { title: '滚动变量（p / q / r）', entries: entries };
  }

  function push(opts) {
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

  push({
    classes: {},
    hud: { label: '变量初值', value: 'p = 0，q = 0，r = 1' },
    line: [3],
    map: variablesMap(null, null),
    explain: '只保留三个变量：<code>p = q = 0</code>，<code>r = 1</code>。每轮把窗口整体右移，r 更新后就是爬到当前台阶的方法数。'
  });

  for (let i = 1; i <= n; i++) {
    const readClasses = {};
    for (let k = 1; k < i; k++) readClasses[k] = 'done';
    readClasses[i] = 'active';
    const pointers = [{ key: 'i', text: 'i = ' + i, cls: 'curr', node: 's' + i }];

    p = q;
    q = r;

    push({
      classes: readClasses,
      pointers: pointers,
      hud: { label: '第 ' + i + ' 轮 · 右移', value: 'p = ' + p + '，q = ' + q },
      line: [5, 6],
      map: variablesMap(['p', 'q'], null),
      explain: '第 ' + i + ' 轮：<code>p = q</code>、<code>q = r</code>，把窗口右移一格；现在 q 保存的是爬到第 ' + (i - 1) + ' 阶的方法数。'
    });

    r = p + q;

    const writeClasses = {};
    for (let k = 1; k < i; k++) writeClasses[k] = 'done';
    writeClasses[i] = 'new-head';

    push({
      classes: writeClasses,
      pointers: pointers,
      hud: { label: 'f(' + i + ')', value: String(r) },
      line: [7],
      map: variablesMap(['r'], ['p', 'q']),
      explain: '<code>r = p + q = ' + p + ' + ' + q + ' = ' + r + '</code>：最后一步要么跨 1 阶、要么跨 2 阶，两种来源相加得到第 ' + i + ' 阶的方法数。'
    });
  }

  const finalClasses = {};
  for (let k = 1; k <= n; k++) finalClasses[k] = 'done';
  finalClasses[n] = 'done new-head';

  push({
    classes: finalClasses,
    hud: { label: '答案', value: String(r) },
    line: [9],
    map: variablesMap(null, null),
    explain: '循环结束，<code>r = ' + r + '</code>：爬到第 ' + n + ' 阶共有 ' + r + ' 种方法，返回 r。'
  });

  return states;
}

function makeDpCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeDpScene(item),
    states: buildDp(item)
  };
}

function makeRollingCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeRollingScene(item),
    states: buildRolling(item)
  };
}

export default {
  id: 70,
  slug: 'climbing-stairs',
  title: '爬楼梯',
  englishTitle: 'Climbing Stairs',
  difficulty: '简单',
  tags: ['动态规划', '数学'],
  example: {
    input: 'n = 2',
    output: '2'
  },
  solutions: [
    {
      id: 'dp-array',
      num: '01',
      tabLabel: '动态规划',
      tabSmall: 'dp 数组',
      title: '动态规划自底向上',
      sub: 'dp[i] = dp[i-1] + dp[i-2]',
      file: '方法一 / dp',
      time: 'O(n)',
      space: 'O(n)',
      idea: 'dp[i] 表示爬到第 i 阶的方法数；最后一步只能跨 1 阶或 2 阶，所以它等于前两阶方法数之和。',
      speed: 900,
      legend: [
        { kind: 'chip hit', label: '来源项' },
        { kind: 'chip fresh', label: '新计算' }
      ],
      code: CODE_DP,
      cases: CASES.map(makeDpCase)
    },
    {
      id: 'rolling-vars',
      num: '02',
      tabLabel: '滚动变量',
      tabSmall: 'O(1) 空间',
      title: '三个变量滚动递推',
      sub: 'p / q / r 交替前移',
      file: '方法二 / rolling',
      time: 'O(n)',
      space: 'O(1)',
      idea: '递推只依赖前两项，用 p、q、r 三个变量滚动保存最近两阶的方法数，把空间降到 O(1)。',
      speed: 950,
      legend: [
        { kind: 'chip hit', label: '参与相加' },
        { kind: 'chip fresh', label: '刚更新' }
      ],
      code: CODE_ROLLING,
      cases: CASES.map(makeRollingCase)
    }
  ]
};
