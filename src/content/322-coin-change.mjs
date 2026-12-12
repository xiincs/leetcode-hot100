const CASES = [
  { label: '示例 1', coins: [1, 2, 5], amount: 11, output: '3' },
  { label: '示例 2', coins: [2], amount: 3, output: '-1' },
  { label: '示例 3', coins: [1], amount: 0, output: '0' }
];

const CODE_AMOUNT = [
  'class Solution {',
  '    public int coinChange(int[] coins, int amount) {',
  '        int max = amount + 1;',
  '        int[] dp = new int[amount + 1];',
  '        Arrays.fill(dp, max);',
  '        dp[0] = 0;',
  '        for (int i = 1; i <= amount; i++) {',
  '            for (int coin : coins) {',
  '                if (coin <= i && dp[i - coin] != max) {',
  '                    dp[i] = Math.min(dp[i], dp[i - coin] + 1);',
  '                }',
  '            }',
  '        }',
  '        return dp[amount] == max ? -1 : dp[amount];',
  '    }',
  '}'
];

const CODE_COIN = [
  'class Solution {',
  '    public int coinChange(int[] coins, int amount) {',
  '        int max = amount + 1;',
  '        int[] dp = new int[amount + 1];',
  '        Arrays.fill(dp, max);',
  '        dp[0] = 0;',
  '        for (int coin : coins) {',
  '            for (int i = coin; i <= amount; i++) {',
  '                if (dp[i - coin] != max) {',
  '                    dp[i] = Math.min(dp[i], dp[i - coin] + 1);',
  '                }',
  '            }',
  '        }',
  '        return dp[amount] == max ? -1 : dp[amount];',
  '    }',
  '}'
];

function inputText(item) {
  return 'coins = [' + item.coins.join(',') + '], amount = ' + item.amount;
}

function layoutFor(amount) {
  const count = amount + 1;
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
  const layout = layoutFor(item.amount);
  const nodes = [];
  for (let k = 0; k <= item.amount; k++) {
    nodes.push({ id: 'a' + k, value: k, cell: true });
  }
  const rowLabels = [];
  if (layout.rows.length > 1) {
    layout.rows.forEach(function (row, index) {
      rowLabels.push({
        text: '金额 ' + row.startIndex + ' – ' + (row.startIndex + row.count - 1),
        top: row.y,
        cls: index === 0 ? 'origin-label' : 'new-label'
      });
    });
  }
  return { type: 'array', nodes: nodes, rowLabels: rowLabels };
}

function createBoard(amount) {
  const layout = layoutFor(amount);

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 0; k <= amount; k++) {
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

  return { amount: amount, push: push };
}

function makeMap(dp, max, hitIndex, freshIndex) {
  const entries = [];
  for (let k = 0; k < dp.length; k++) {
    const entry = { key: 'dp[' + k + ']', value: dp[k] === max ? '∞' : String(dp[k]) };
    if (hitIndex === k) entry.state = 'hit';
    else if (freshIndex === k) entry.state = 'fresh';
    entries.push(entry);
  }
  return { title: 'dp 数组（金额 → 最少硬币数）', entries: entries };
}

function pointerAt(i) {
  return { key: 'i', text: 'i = ' + i, cls: 'curr', node: 'a' + i };
}

/* ───────────────── 方法一：金额外循环，枚举硬币 ───────────────── */

function buildAmountOuter(item) {
  const amount = item.amount;
  const coins = item.coins;
  const max = amount + 1;
  const dp = new Array(amount + 1).fill(max);
  const board = createBoard(amount);
  const states = [];

  board.push(states, {
    classes: {},
    hud: { label: 'dp 初值', value: '全部 = ∞' },
    line: [3, 4, 5],
    map: makeMap(dp, max, null, null),
    explain: '创建 dp 数组，长度 amount + 1。用 <code>amount + 1</code> 表示凑不出来（∞），先把所有金额填成 ∞。'
  });

  dp[0] = 0;

  board.push(states, {
    classes: { 0: 'done new-head' },
    hud: { label: 'dp[0]', value: '0' },
    line: [6],
    map: makeMap(dp, max, null, 0),
    explain: '<code>dp[0] = 0</code>：凑出金额 0 不需要任何硬币，这是递推的起点。'
  });

  for (let i = 1; i <= amount; i++) {
    const valid = [];
    for (let ci = 0; ci < coins.length; ci++) {
      const c = coins[ci];
      if (c <= i && dp[i - c] !== max) valid.push(c);
    }

    if (!valid.length) {
      const classes = {};
      for (let k = 0; k < i; k++) classes[k] = 'done';
      classes[i] = 'done new-head';
      board.push(states, {
        classes: classes,
        pointers: [pointerAt(i)],
        hud: { label: 'dp[' + i + ']', value: '∞' },
        line: [8, 9],
        map: makeMap(dp, max, null, i),
        explain: '硬币面额都大于 ' + i + '，或者凑不出对应的前置金额，<code>dp[' + i + ']</code> 保持 ∞，金额 ' + i + ' 暂时凑不出来。'
      });
      continue;
    }

    for (let vi = 0; vi < valid.length; vi++) {
      const c = valid[vi];
      const source = i - c;
      const base = dp[source];
      const candidate = base + 1;
      const old = dp[i];
      const improved = candidate < old;
      if (improved) dp[i] = candidate;
      const isLast = vi === valid.length - 1;

      const classes = {};
      for (let k = 0; k < i; k++) classes[k] = 'done';
      classes[source] = 'active';
      classes[i] = isLast ? 'done new-head' : 'new-head';

      const tail = isLast
        ? ' 可用硬币全部尝试完毕，<code>dp[' + i + '] = ' + (dp[i] === max ? '∞' : dp[i]) + '</code> 确定。'
        : '';

      board.push(states, {
        classes: classes,
        pointers: [pointerAt(i)],
        hud: { label: 'dp[' + i + ']', value: dp[i] === max ? '∞' : String(dp[i]) },
        line: [9, 10],
        map: makeMap(dp, max, source, i),
        explain: '用一枚 ' + c + ' 硬币：候选 <code>dp[' + source + '] + 1 = ' + base + ' + 1 = ' + candidate +
          '</code>' + (improved
            ? '，比当前值 ' + (old === max ? '∞' : old) + ' 更小，更新 <code>dp[' + i + '] = ' + candidate + '</code>。'
            : '，不比当前值 ' + (old === max ? '∞' : old) + ' 更小，保持不变。') + tail
      });
    }
  }

  const finalClasses = {};
  for (let k = 0; k <= amount; k++) finalClasses[k] = 'done';
  finalClasses[amount] = 'done new-head';

  board.push(states, {
    classes: finalClasses,
    hud: { label: '答案', value: dp[amount] === max ? '-1' : String(dp[amount]) },
    line: [14],
    map: makeMap(dp, max, null, amount),
    explain: dp[amount] === max
      ? '<code>dp[' + amount + ']</code> 仍是 ∞，说明没有任何组合能凑出 ' + amount + '，返回 <code>-1</code>。'
      : '返回 <code>dp[' + amount + '] = ' + dp[amount] + '</code>：最少需要 ' + dp[amount] + ' 枚硬币。'
  });

  return states;
}

/* ───────────────── 方法二：硬币外循环，完全背包 ───────────────── */

function coinDoneClasses(c, amount) {
  const classes = {};
  for (let k = c; k <= amount; k++) classes[k] = 'done';
  return classes;
}

function buildCoinOuter(item) {
  const amount = item.amount;
  const coins = item.coins;
  const max = amount + 1;
  const dp = new Array(amount + 1).fill(max);
  const board = createBoard(amount);
  const states = [];

  board.push(states, {
    classes: {},
    hud: { label: 'dp 初值', value: '全部 = ∞' },
    line: [3, 4, 5],
    map: makeMap(dp, max, null, null),
    explain: '创建 dp 数组，用 <code>amount + 1</code> 表示凑不出来（∞），先把所有金额初始化为 ∞。'
  });

  dp[0] = 0;

  board.push(states, {
    classes: { 0: 'done new-head' },
    hud: { label: 'dp[0]', value: '0' },
    line: [6],
    map: makeMap(dp, max, null, 0),
    explain: '<code>dp[0] = 0</code>：金额 0 不需要硬币，作为完全背包的起点。'
  });

  for (let ci = 0; ci < coins.length; ci++) {
    const c = coins[ci];
    if (c > amount) continue;

    board.push(states, {
      classes: {},
      hud: { label: 'coin = ' + c, value: '向右扫描' },
      line: [7],
      map: makeMap(dp, max, null, null),
      explain: '换用面额 ' + c + ' 的硬币：从金额 ' + c + ' 开始向右扫描，<code>dp[i]</code> 可以由 <code>dp[i - ' + c + '] + 1</code> 更新。'
    });

    for (let i = c; i <= amount; i++) {
      const source = i - c;
      const base = dp[source];
      const classes = {};
      for (let k = c; k < i; k++) classes[k] = 'done';
      classes[source] = 'active';
      classes[i] = 'new-head';

      if (base === max) {
        board.push(states, {
          classes: classes,
          pointers: [pointerAt(i)],
          hud: { label: 'dp[' + i + ']', value: '跳过' },
          line: [9],
          map: makeMap(dp, max, source, null),
          explain: '金额 ' + source + ' 还是 ∞，加一枚 ' + c + ' 也凑不出 ' + i + '，跳过这次更新。'
        });
        continue;
      }

      const candidate = base + 1;
      const old = dp[i];
      const improved = candidate < old;
      if (improved) dp[i] = candidate;

      board.push(states, {
        classes: classes,
        pointers: [pointerAt(i)],
        hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
        line: [10],
        map: makeMap(dp, max, source, i),
        explain: '用一枚 ' + c + ' 硬币：候选 <code>dp[' + source + '] + 1 = ' + base + ' + 1 = ' + candidate +
          '</code>' + (improved
            ? '，比原来的 ' + (old === max ? '∞' : old) + ' 小，更新 <code>dp[' + i + '] = ' + candidate + '</code>。'
            : '，不小于当前的 ' + old + '，保持不变。')
      });
    }

    board.push(states, {
      classes: coinDoneClasses(c, amount),
      hud: { label: 'coin = ' + c, value: '扫描完成' },
      line: [8],
      map: makeMap(dp, max, null, null),
      explain: '面额 ' + c + ' 的扫描结束，dp 数组中保留的是目前的最优值。'
    });
  }

  const finalClasses = {};
  for (let k = 0; k <= amount; k++) finalClasses[k] = 'done';
  finalClasses[amount] = 'done new-head';

  board.push(states, {
    classes: finalClasses,
    hud: { label: '答案', value: dp[amount] === max ? '-1' : String(dp[amount]) },
    line: [14],
    map: makeMap(dp, max, null, amount),
    explain: dp[amount] === max
      ? '所有硬币都扫描完了，<code>dp[' + amount + ']</code> 仍是 ∞，没有任何组合能凑出 ' + amount + '，返回 <code>-1</code>。'
      : '所有硬币扫描完毕，返回 <code>dp[' + amount + '] = ' + dp[amount] + '</code>：最少需要 ' + dp[amount] + ' 枚硬币。'
  });

  return states;
}

function makeAmountCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildAmountOuter(item)
  };
}

function makeCoinCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildCoinOuter(item)
  };
}

export default {
  id: 322,
  slug: 'coin-change',
  title: '零钱兑换',
  englishTitle: 'Coin Change',
  difficulty: '中等',
  tags: ['动态规划', '完全背包'],
  example: {
    input: 'coins = [1,2,5], amount = 11',
    output: '3'
  },
  solutions: [
    {
      id: 'amount-outer',
      num: '01',
      tabLabel: '按金额递推',
      tabSmall: 'amount 外循环',
      title: '按金额从小到大递推',
      sub: '枚举硬币 / dp[i] = min(dp[i-c] + 1)',
      file: '方法一 / 金额外循环',
      time: 'O(amount × n)',
      space: 'O(amount)',
      idea: 'dp[i] 表示凑出金额 i 的最少硬币数；对每个金额枚举所有硬币，取最小候选。',
      speed: 780,
      legend: [
        { kind: 'chip hit', label: '前置金额' },
        { kind: 'chip fresh', label: '当前 dp[i]' }
      ],
      code: CODE_AMOUNT,
      cases: CASES.map(makeAmountCase)
    },
    {
      id: 'coin-outer',
      num: '02',
      tabLabel: '硬币外循环',
      tabSmall: '完全背包',
      title: '完全背包：按硬币扫描',
      sub: '每种硬币从左到右刷新 dp',
      file: '方法二 / 完全背包',
      time: 'O(amount × n)',
      space: 'O(amount)',
      idea: '把每种硬币看作物品，金额从小到大扫描，允许同一枚硬币重复使用。',
      speed: 830,
      legend: [
        { kind: 'chip hit', label: '前置金额' },
        { kind: 'chip fresh', label: '当前 dp[i]' }
      ],
      code: CODE_COIN,
      cases: CASES.map(makeCoinCase)
    }
  ]
};
