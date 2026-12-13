const Y = 42;

const CASES = [
  { label: '示例 1', nums: [1, 2, 3, 1], output: '4' },
  { label: '示例 2', nums: [2, 7, 9, 3, 1], output: '12' },
  { label: '单间房屋', nums: [5], output: '5' },
  { label: '隔空选择', nums: [2, 1, 1, 2], output: '4' }
];

const CODE_DP = [
  'class Solution {',
  '    public int rob(int[] nums) {',
  '        int n = nums.length;',
  '        if (n == 1) {',
  '            return nums[0];',
  '        }',
  '        int[] dp = new int[n];',
  '        dp[0] = nums[0];',
  '        dp[1] = Math.max(nums[0], nums[1]);',
  '        for (int i = 2; i < n; i++) {',
  '            dp[i] = Math.max(dp[i - 1], dp[i - 2] + nums[i]);',
  '        }',
  '        return dp[n - 1];',
  '    }',
  '}'
];

const CODE_ROLLING = [
  'class Solution {',
  '    public int rob(int[] nums) {',
  '        int prev2 = 0;',
  '        int prev1 = 0;',
  '        for (int num : nums) {',
  '            int cur = Math.max(prev1, prev2 + num);',
  '            prev2 = prev1;',
  '            prev1 = cur;',
  '        }',
  '        return prev1;',
  '    }',
  '}'
];

function xsFor(count) {
  if (count <= 1) return [50];
  const step = Math.min(14, 64 / (count - 1));
  const spread = step * (count - 1);
  const start = 50 - spread / 2;
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(start + step * i);
  return xs;
}

function makeScene(item) {
  return {
    type: 'array',
    nodes: item.nums.map(function (value, index) {
      return { id: 'n' + index, value: value, index: index, cell: true };
    }),
    rowLabels: []
  };
}

function inputText(item) {
  return 'nums = [' + item.nums.join(',') + ']';
}

function chosenText(chosen) {
  if (!chosen.size) return '不偷任何房屋（金额为 0）';
  const list = Array.from(chosen).sort(function (a, b) { return a - b; });
  return '下标 ' + list.join('、') + ' 的房屋';
}

function selectionFromDp(nums, dp) {
  const chosen = new Set();
  let i = nums.length - 1;
  while (i >= 0) {
    if (i === 0) {
      chosen.add(0);
      break;
    }
    if (i === 1) {
      if (nums[0] >= nums[1]) chosen.add(0);
      else chosen.add(1);
      break;
    }
    if (dp[i] === dp[i - 1]) {
      i -= 1;
    } else {
      chosen.add(i);
      i -= 2;
    }
  }
  return chosen;
}

function selectionFromTake(take) {
  const chosen = new Set();
  let i = take.length - 1;
  while (i >= 0) {
    if (take[i]) {
      chosen.add(i);
      i -= 2;
    } else {
      i -= 1;
    }
  }
  return chosen;
}

function dpEntries(dp, freshIndex) {
  const entries = [];
  dp.forEach(function (value, index) {
    if (value == null) return;
    const entry = { key: 'dp[' + index + ']', value: String(value) };
    if (index === freshIndex) entry.state = 'fresh';
    entries.push(entry);
  });
  return entries;
}

function makeNodeStates(nums, xs, current, doneCount, chosen) {
  const nodes = {};
  for (let k = 0; k < nums.length; k++) {
    let cls = 'idle';
    if (k < doneCount) cls = 'done';
    if (chosen && chosen.has(k)) cls = 'new-head';
    if (current === k) {
      cls = (k < doneCount) ? 'done active' : 'active';
    }
    nodes['n' + k] = { x: xs[k], y: Y, state: cls };
  }
  return nodes;
}

function pointerI(index) {
  return { key: 'i', text: 'i = ' + index, cls: 'curr', node: 'n' + index };
}

/* ───────────────── 方法一：dp 数组 ───────────────── */

function buildDp(item) {
  const nums = item.nums;
  const n = nums.length;
  const xs = xsFor(n);
  const states = [];
  const dp = new Array(n).fill(null);

  function push(opts) {
    states.push({
      nodes: makeNodeStates(nums, xs, opts.current, opts.doneCount, opts.chosen),
      edges: [],
      pointers: opts.pointer ? [opts.pointer] : [],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: { title: 'dp 表：dp[i] 表示前 i + 1 家的最高金额', entries: dpEntries(dp, opts.fresh) }
    });
  }

  if (n === 1) {
    push({
      current: 0,
      doneCount: 0,
      line: [3, 4],
      hud: { label: 'n = 1', value: '只有一间房屋' },
      explain: '数组只有一间房屋，<code>n == 1</code>，直接返回它的金额。'
    });

    dp[0] = nums[0];
    push({
      current: null,
      doneCount: 1,
      chosen: new Set([0]),
      fresh: 0,
      line: [5],
      hud: { label: '最高金额', value: String(nums[0]) },
      explain: '没有相邻约束，直接偷这间房屋，返回 <code>nums[0] = ' + nums[0] + '</code>。'
    });
    return states;
  }

  push({
    current: null,
    doneCount: 0,
    line: [3, 7],
    hud: { label: '准备', value: 'dp 长度 = ' + n },
    explain: '创建长度为 ' + n + ' 的 <code>dp</code> 数组；<code>dp[i]</code> 表示考虑下标 0..i 的房屋能偷到的最高金额。'
  });

  dp[0] = nums[0];
  push({
    current: 0,
    doneCount: 0,
    fresh: 0,
    line: [8],
    hud: { label: 'dp[0]', value: String(dp[0]) },
    explain: '只有第一间房屋时只能偷它，<code>dp[0] = nums[0] = ' + dp[0] + '</code>。'
  });

  dp[1] = Math.max(nums[0], nums[1]);
  push({
    current: 1,
    doneCount: 1,
    fresh: 1,
    line: [9],
    hud: { label: 'dp[1]', value: String(dp[1]) },
    explain: '前两间房屋只能二选一：<code>max(' + nums[0] + ', ' + nums[1] + ') = ' + dp[1] + '</code>。'
  });

  for (let i = 2; i < n; i++) {
    const rob = dp[i - 2] + nums[i];
    const skip = dp[i - 1];

    push({
      current: i,
      doneCount: i,
      pointer: pointerI(i),
      line: [10, 11],
      hud: { label: '比较', value: '偷 = ' + rob + ' · 不偷 = ' + skip },
      explain: '来到下标 ' + i + ' 的房屋：偷它需要跳过上一家，得到 <code>dp[' + (i - 2) + '] + ' +
        nums[i] + ' = ' + rob + '</code>；不偷它则保持 <code>dp[' + (i - 1) + '] = ' + skip + '</code>。'
    });

    dp[i] = Math.max(skip, rob);
    push({
      current: i,
      doneCount: i + 1,
      fresh: i,
      line: [11],
      hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
      explain: '取两者较大值：<code>dp[' + i + '] = max(' + skip + ', ' + rob + ') = ' + dp[i] + '</code>。'
    });
  }

  const chosen = selectionFromDp(nums, dp);
  push({
    current: null,
    doneCount: n,
    chosen: chosen,
    line: [13],
    hud: { label: '最高金额', value: String(dp[n - 1]) },
    explain: '遍历完成，答案是 <code>dp[' + (n - 1) + '] = ' + dp[n - 1] + '</code>。回溯决策可以选出 ' +
      chosenText(chosen) + '，金额之和正好是 ' + dp[n - 1] + '。'
  });

  return states;
}

/* ───────────────── 方法二：滚动变量 ───────────────── */

function buildRolling(item) {
  const nums = item.nums;
  const n = nums.length;
  const xs = xsFor(n);
  const states = [];
  const take = new Array(n).fill(false);

  let prev2 = 0;
  let prev1 = 0;

  function entries(freshKey) {
    const list = [
      { key: 'prev2', value: String(prev2) },
      { key: 'prev1', value: String(prev1) }
    ];
    if (freshKey) {
      list.forEach(function (entry) {
        if (entry.key === freshKey) entry.state = 'fresh';
      });
    }
    return list;
  }

  function push(opts) {
    states.push({
      nodes: makeNodeStates(nums, xs, opts.current, opts.doneCount, opts.chosen),
      edges: [],
      pointers: opts.pointer ? [opts.pointer] : [],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: { title: '滚动变量：prev2 / prev1', entries: opts.mapEntries }
    });
  }

  push({
    current: null,
    doneCount: 0,
    line: [3, 4],
    hud: { label: '初始', value: 'prev2 = 0 · prev1 = 0' },
    mapEntries: entries(),
    explain: '初始化两个变量：<code>prev2 = 0</code> 表示前前一项的答案，<code>prev1 = 0</code> 表示前一项的答案。'
  });

  for (let i = 0; i < n; i++) {
    const rob = prev2 + nums[i];
    const skip = prev1;
    const cur = Math.max(skip, rob);
    take[i] = rob > skip;

    const considerEntries = [
      { key: 'prev2', value: String(prev2) },
      { key: 'prev1', value: String(prev1) },
      { key: 'cur', value: String(cur), state: 'fresh' }
    ];

    push({
      current: i,
      doneCount: i,
      pointer: pointerI(i),
      line: [5, 6],
      hud: { label: 'cur', value: String(cur) },
      mapEntries: considerEntries,
      explain: '处理金额为 ' + nums[i] + ' 的房屋：<code>cur = max(prev1, prev2 + num) = max(' +
        skip + ', ' + prev2 + ' + ' + nums[i] + ') = ' + cur + '</code>。'
    });

    const oldPrev1 = prev1;
    prev2 = oldPrev1;
    prev1 = cur;

    push({
      current: i,
      doneCount: i + 1,
      line: [7, 8],
      hud: { label: 'prev1', value: String(prev1) },
      mapEntries: entries('prev1'),
      explain: '滚动更新：<code>prev2 = ' + oldPrev1 + '</code>，<code>prev1 = ' + cur +
        '</code>，为下一间房屋保留最近两项答案。'
    });
  }

  const chosen = selectionFromTake(take);

  push({
    current: null,
    doneCount: n,
    chosen: chosen,
    line: [10],
    hud: { label: '最高金额', value: String(prev1) },
    mapEntries: entries(),
    explain: '所有房屋处理完毕，<code>prev1 = ' + prev1 + '</code> 就是最高金额。回溯每一步的选择，' +
      '最终偷 ' + chosenText(chosen) + '，金额之和为 ' + prev1 + '。'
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

function makeRollingCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildRolling(item)
  };
}

export default {
  id: 198,
  slug: 'house-robber',
  title: '打家劫舍',
  englishTitle: 'House Robber',
  difficulty: '中等',
  tags: ['数组', '动态规划'],
  example: {
    input: 'nums = [1,2,3,1]',
    output: '4'
  },
  solutions: [
    {
      id: 'dp-array',
      num: '01',
      tabLabel: 'DP 数组',
      tabSmall: 'O(n) 空间',
      title: 'dp 数组记录每家为止的最高金额',
      sub: 'dp[i] = max(不偷, 偷)',
      file: '方法一 / DP',
      time: 'O(n)',
      space: 'O(n)',
      idea: 'dp[i] 表示考虑前 i+1 家能偷到的最高金额：不偷第 i 家取 dp[i-1]；偷第 i 家取 dp[i-2] + nums[i]，两者取较大值。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '新计算的 dp[i]' },
        { kind: 'chip done', label: '已处理房屋' },
        { kind: 'chip match', label: '最终选择' }
      ],
      code: CODE_DP,
      cases: CASES.map(makeDpCase)
    },
    {
      id: 'rolling-dp',
      num: '02',
      tabLabel: '滚动变量',
      tabSmall: 'O(1) 空间',
      title: '只保留前两项的滚动 DP',
      sub: 'prev2 / prev1 / cur',
      file: '方法二 / 滚动数组',
      time: 'O(n)',
      space: 'O(1)',
      idea: 'dp[i] 只依赖 dp[i-1] 与 dp[i-2]，因此用 prev2、prev1 两个变量滚动更新即可，空间降到 O(1)。',
      speed: 880,
      legend: [
        { kind: 'chip fresh', label: '刚更新的变量' },
        { kind: 'chip done', label: '已处理房屋' },
        { kind: 'chip match', label: '最终选择' }
      ],
      code: CODE_ROLLING,
      cases: CASES.map(makeRollingCase)
    }
  ]
};
