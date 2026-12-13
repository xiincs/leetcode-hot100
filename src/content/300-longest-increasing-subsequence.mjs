const CASES = [
  { label: '示例 1', nums: [10, 9, 2, 5, 3, 7, 101, 18], output: '4' },
  { label: '示例 2', nums: [0, 1, 0, 3, 2, 3], output: '4' },
  { label: '全部相等', nums: [7, 7, 7, 7, 7, 7, 7], output: '1' },
  { label: '递减数组', nums: [5, 4, 3, 2, 1], output: '1' }
];

const CODE_DP = [
  'class Solution {',
  '    public int lengthOfLIS(int[] nums) {',
  '        int n = nums.length;',
  '        int[] dp = new int[n];',
  '        int[] parent = new int[n];',
  '        int best = 0;',
  '        Arrays.fill(dp, 1);',
  '        Arrays.fill(parent, -1);',
  '        for (int i = 0; i < n; i++) {',
  '            for (int j = 0; j < i; j++) {',
  '                if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) {',
  '                    dp[i] = dp[j] + 1;',
  '                    parent[i] = j;',
  '                }',
  '            }',
  '            if (dp[i] > dp[best]) {',
  '                best = i;',
  '            }',
  '        }',
  '        return dp[best];',
  '    }',
  '}'
];

const CODE_GREEDY = [
  'class Solution {',
  '    public int lengthOfLIS(int[] nums) {',
  '        int[] tails = new int[nums.length];',
  '        int len = 0;',
  '        for (int num : nums) {',
  '            int left = 0;',
  '            int right = len;',
  '            while (left < right) {',
  '                int mid = left + (right - left) / 2;',
  '                if (tails[mid] < num) {',
  '                    left = mid + 1;',
  '                } else {',
  '                    right = mid;',
  '                }',
  '            }',
  '            tails[left] = num;',
  '            if (left == len) {',
  '                len++;',
  '            }',
  '        }',
  '        return len;',
  '    }',
  '}'
];

const DP_TITLE = 'dp 数组（下标 → 以该元素结尾的 LIS 长度）';
const TAILS_TITLE = 'tails 数组（长度 k+1 的最小结尾值）';

function inputText(item) {
  return 'nums = [' + item.nums.join(',') + ']';
}

function xsFor(count) {
  if (count <= 1) return [50];
  const step = Math.min(9.5, 60 / (count - 1));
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

/* ───────────────── 方法一：O(n²) 动态规划 ───────────────── */

function buildDp(item) {
  const nums = item.nums;
  const n = nums.length;
  const xs = xsFor(n);
  const Y = 46;
  const dp = new Array(n).fill(1);
  const parent = new Array(n).fill(-1);
  const states = [];
  let best = 0;

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      nodes['n' + k] = { x: xs[k], y: Y, state: classes[k] || 'idle' };
    }
    return nodes;
  }

  function ptr(index, key, text, cls) {
    return { key: key, text: text, cls: cls, node: 'n' + index };
  }

  function dpEntries(hitIndex, freshIndex) {
    return dp.map(function (value, index) {
      const entry = { key: 'dp[' + index + ']', value: String(value) };
      if (hitIndex === index) entry.state = 'hit';
      else if (freshIndex === index) entry.state = 'fresh';
      return entry;
    });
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
      map: { title: DP_TITLE, entries: dpEntries(opts.hit, opts.fresh) }
    });
  }

  push({
    classes: {},
    hud: { label: '当前最长', value: '1' },
    line: [3, 4, 5, 6, 7, 8],
    hit: null,
    fresh: null,
    explain: '初始化：<code>dp[i] = 1</code>（每个元素自身构成一个长度为 1 的子序列），' +
      '<code>parent[i] = -1</code>，<code>best = 0</code>。'
  });

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      const candidate = dp[j] + 1;
      const improved = nums[j] < nums[i] && candidate > dp[i];
      const old = dp[i];

      if (improved) {
        dp[i] = candidate;
        parent[i] = j;
      }

      const classes = {};
      for (let k = 0; k < i; k++) classes[k] = 'done';
      classes[j] = 'ahead';
      classes[i] = 'active';

      const pointers = [
        ptr(i, 'i', 'i = ' + i, 'curr'),
        ptr(j, 'j', 'j = ' + j, 'next')
      ];

      if (improved) {
        push({
          classes: classes,
          pointers: pointers,
          hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
          line: [11, 12, 13],
          hit: j,
          fresh: i,
          explain: 'nums[' + j + '] = ' + nums[j] + ' < nums[' + i + '] = ' + nums[i] +
            '，且候选 <code>dp[' + j + '] + 1 = ' + candidate + '</code> 大于原来的 dp[' + i +
            '] = ' + old + '，更新 <code>dp[' + i + '] = ' + candidate +
            '</code>，parent[' + i + '] = ' + j + '。'
        });
      } else {
        let why;
        if (nums[j] >= nums[i]) {
          why = 'nums[' + j + '] = ' + nums[j] + ' ≥ nums[' + i + '] = ' + nums[i] + '，不能接在它后面';
        } else {
          why = '候选 dp[' + j + '] + 1 = ' + candidate + ' 不大于当前 dp[' + i + '] = ' + old;
        }
        push({
          classes: classes,
          pointers: pointers,
          hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
          line: [11],
          hit: j,
          fresh: i,
          explain: why + '，不更新 dp[' + i + ']。'
        });
      }
    }

    const before = best;
    if (dp[i] > dp[best]) best = i;

    const finalizeClasses = {};
    for (let k = 0; k <= i; k++) finalizeClasses[k] = 'done';
    finalizeClasses[best] = 'done new-head';

    push({
      classes: finalizeClasses,
      pointers: [ptr(i, 'i', 'i = ' + i, 'curr')],
      hud: { label: '当前最长', value: String(dp[best]) },
      line: [16, 17],
      hit: best,
      fresh: null,
      explain: before === best
        ? 'dp[' + i + '] = ' + dp[i] + '，没有超过当前最长值 ' + dp[best] + '，best 保持不变。'
        : 'dp[' + i + '] = ' + dp[i] + ' 超过之前的最长值，<code>best = ' + i + '</code>。'
    });
  }

  const lisIndices = [];
  let cursor = best;
  while (cursor !== -1) {
    lisIndices.unshift(cursor);
    cursor = parent[cursor];
  }

  const finalClasses = {};
  for (let k = 0; k < n; k++) finalClasses[k] = 'done';
  lisIndices.forEach(function (index) { finalClasses[index] = 'done new-head'; });

  const lisValues = lisIndices.map(function (index) { return nums[index]; });

  states.push({
    nodes: makeNodes(finalClasses),
    edges: [],
    pointers: [],
    frames: [],
    hud: { label: '答案', value: String(dp[best]) },
    line: [20],
    explain: '最长递增子序列长度为 <code>' + dp[best] + '</code>，例如 [' +
      lisValues.join(', ') + ']（按 parent 指针回溯得到）。',
    map: { title: DP_TITLE, entries: dpEntries(best, null) }
  });

  return states;
}

/* ───────────────── 方法二：贪心 + 二分 ───────────────── */

function buildGreedy(item) {
  const nums = item.nums;
  const n = nums.length;
  const xs = xsFor(n);
  const Y = 46;
  const tails = [];
  const states = [];
  let len = 0;

  function makeNodes(currentId, processed) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      let cls = 'idle';
      if (k < processed) cls = 'done';
      if (k === currentId) {
        cls = k < processed ? 'done active' : 'active';
      }
      nodes['n' + k] = { x: xs[k], y: Y, state: cls };
    }
    return nodes;
  }

  function ptr(index) {
    return { key: 'i', text: 'num = ' + nums[index], cls: 'curr', node: 'n' + index };
  }

  function tailsEntries(hitIndex, freshIndex) {
    return tails.map(function (value, index) {
      const entry = { key: 'tails[' + index + ']', value: String(value) };
      if (hitIndex === index) entry.state = 'hit';
      else if (freshIndex === index) entry.state = 'fresh';
      return entry;
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current, opts.processed),
      edges: [],
      pointers: opts.current == null ? [] : [ptr(opts.current)],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: { title: TAILS_TITLE, entries: tailsEntries(opts.hit, opts.fresh) }
    });
  }

  push({
    current: null,
    processed: 0,
    hud: { label: '长度', value: '0' },
    line: [3, 4],
    hit: null,
    fresh: null,
    explain: '初始化：<code>tails</code> 为空，<code>len = 0</code>。' +
      'tails[k] 表示「长度为 k+1 的递增子序列」能取得的最小结尾值。'
  });

  for (let i = 0; i < n; i++) {
    const num = nums[i];
    let left = 0;
    let right = len;

    push({
      current: i,
      processed: i,
      hud: { label: '当前 num', value: num + ' · i = ' + i },
      line: [5, 6, 7],
      hit: null,
      fresh: null,
      explain: '处理 nums[' + i + '] = ' + num + '：在 tails[0..' + len +
        ') 中二分查找第一个不小于 ' + num + ' 的位置。'
    });

    while (left < right) {
      const mid = left + Math.floor((right - left) / 2);

      push({
        current: i,
        processed: i,
        hud: { label: '二分', value: 'l=' + left + ', r=' + right + ', mid=' + mid },
        line: [8, 9],
        hit: mid,
        fresh: null,
        explain: '中点 mid = ' + mid + '：<code>tails[' + mid + '] = ' + tails[mid] +
          '</code>，与当前值 ' + num + ' 比较。'
      });

      if (tails[mid] < num) {
        left = mid + 1;
        push({
          current: i,
          processed: i,
          hud: { label: '区间', value: '[' + left + ', ' + right + ')' },
          line: [10, 11],
          hit: mid,
          fresh: null,
          explain: '<code>tails[' + mid + '] = ' + tails[mid] + ' < ' + num +
            '</code>，答案位置在右半区，<code>left = mid + 1 = ' + left + '</code>。'
        });
      } else {
        right = mid;
        push({
          current: i,
          processed: i,
          hud: { label: '区间', value: '[' + left + ', ' + right + ')' },
          line: [12, 13],
          hit: mid,
          fresh: null,
          explain: '<code>tails[' + mid + '] = ' + tails[mid] + ' ≥ ' + num +
            '</code>，答案位置在左半区（包含 mid），<code>right = mid = ' + right + '</code>。'
        });
      }
    }

    const appended = left === len;
    tails[left] = num;
    if (appended) len++;

    push({
      current: i,
      processed: i,
      hud: { label: '长度', value: String(len) },
      line: appended ? [16, 17, 18] : [16],
      hit: null,
      fresh: left,
      explain: appended
        ? '<code>left == len</code>，' + num + ' 比当前所有结尾值都大，追加到 tails 末尾，长度变为 ' + len + '。'
        : '<code>tails[' + left + ']</code> 被替换为 ' + num +
          '，让长度 ' + (left + 1) + ' 的子序列结尾更小；总长度仍为 ' + len + '。'
    });
  }

  const finalClasses = {};
  for (let k = 0; k < n; k++) finalClasses[k] = 'done';

  states.push({
    nodes: makeNodes(null, n),
    edges: [],
    pointers: [],
    frames: [],
    hud: { label: '答案', value: String(len) },
    line: [21],
    explain: 'tails 的长度 <code>' + len + '</code> 就是最长递增子序列的长度。' +
      '注意：tails 中的元素不一定构成原数组中的真实子序列，它只用于统计长度。',
    map: { title: TAILS_TITLE, entries: tailsEntries(null, null) }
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

function makeGreedyCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildGreedy(item)
  };
}

export default {
  id: 300,
  slug: 'longest-increasing-subsequence',
  title: '最长递增子序列',
  englishTitle: 'Longest Increasing Subsequence',
  difficulty: '中等',
  tags: ['数组', '动态规划', '二分查找', '贪心'],
  example: {
    input: 'nums = [10,9,2,5,3,7,101,18]',
    output: '4'
  },
  solutions: [
    {
      id: 'dp-quadratic',
      num: '01',
      tabLabel: '动态规划',
      tabSmall: 'O(n²)',
      title: '以每个元素结尾的 LIS',
      sub: '枚举前驱 / dp[j] + 1',
      file: '方法一 / DP',
      time: 'O(n²)',
      space: 'O(n)',
      idea: 'dp[i] 表示以 nums[i] 结尾的最长递增子序列长度。枚举所有 j < i，若 nums[j] < nums[i]，就用 dp[j] + 1 更新 dp[i]，同时记录 parent 以便最后还原一条具体子序列。',
      speed: 820,
      legend: [
        { kind: 'chip fresh', label: '当前 i' },
        { kind: 'chip ahead', label: '候选 j' },
        { kind: 'chip hit', label: '参照 dp[j]' },
        { kind: 'chip done', label: '已处理' },
        { kind: 'chip match', label: '最长 LIS 路径' }
      ],
      code: CODE_DP,
      cases: CASES.map(makeDpCase)
    },
    {
      id: 'greedy-binary',
      num: '02',
      tabLabel: '贪心 + 二分',
      tabSmall: 'O(n log n)',
      title: 'tails 数组 + 二分查找',
      sub: '维护每个长度的最小结尾 / lower_bound',
      file: '方法二 / patience sorting',
      time: 'O(n log n)',
      space: 'O(n)',
      idea: '维护 tails：tails[k] 是长度为 k+1 的递增子序列能取到的最小结尾值。对每个 num 二分查找第一个不小于 num 的位置并替换；若位置等于当前长度，则长度加一。tails 本身不一定是真实子序列，但长度始终正确。',
      speed: 860,
      legend: [
        { kind: 'chip fresh', label: '当前 num / 更新位置' },
        { kind: 'chip hit', label: '二分 mid' },
        { kind: 'chip done', label: '已处理' }
      ],
      code: CODE_GREEDY,
      cases: CASES.map(makeGreedyCase)
    }
  ]
};
