const Y = 44;

const CASES = [
  { label: '示例 1', nums: [2, 7, 11, 15], target: 9, output: '[0, 1]' },
  { label: '示例 2', nums: [3, 2, 4], target: 6, output: '[1, 2]' },
  { label: '示例 3', nums: [3, 3], target: 6, output: '[0, 1]' }
];

const CODE_BRUTE = [
  'class Solution {',
  '    public int[] twoSum(int[] nums, int target) {',
  '        for (int i = 0; i < nums.length; i++) {',
  '            for (int j = i + 1; j < nums.length; j++) {',
  '                if (nums[i] + nums[j] == target) {',
  '                    return new int[]{i, j};',
  '                }',
  '            }',
  '        }',
  '        return new int[]{};',
  '    }',
  '}'
];

const CODE_HASH = [
  'class Solution {',
  '    public int[] twoSum(int[] nums, int target) {',
  '        Map<Integer, Integer> seen = new HashMap<>();',
  '        for (int i = 0; i < nums.length; i++) {',
  '            int need = target - nums[i];',
  '            if (seen.containsKey(need)) {',
  '                return new int[]{seen.get(need), i};',
  '            }',
  '            seen.put(nums[i], i);',
  '        }',
  '        return new int[]{};',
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

function inputText(item) {
  return 'nums = [' + item.nums.join(',') + '], target = ' + item.target;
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

function buildBrute(item) {
  const nums = item.nums;
  const n = nums.length;
  const xs = xsFor(n);
  const target = item.target;
  const states = [];

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      nodes['n' + k] = { x: xs[k], y: Y, state: classes[k] || 'idle' };
    }
    return nodes;
  }

  function ptr(key, text, cls, index) {
    if (index == null) {
      return { key: key, text: text, cls: cls, node: null, unboundX: 91, yRef: 'n' + (n - 1) };
    }
    return { key: key, text: text, cls: cls, node: 'n' + index };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.classes),
      edges: [],
      pointers: opts.pointers,
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  const initClasses = {};
  initClasses[0] = 'active';
  push({
    classes: initClasses,
    pointers: [ptr('i', 'i = 0', 'left', 0), ptr('j', 'j = ?', 'right', null)],
    hud: { label: '已检查对数', value: '0' },
    line: [3],
    explain: '初始化：外层指针 <code>i = 0</code>，内层 <code>j</code> 从 <code>i + 1</code> 开始。暴力枚举会检查所有 (i, j) 组合。'
  });

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const sum = nums[i] + nums[j];
      const pointers = [ptr('i', 'i = ' + i, 'left', i), ptr('j', 'j = ' + j, 'right', j)];

      if (sum === target) {
        const classes = {};
        for (let k = 0; k < i; k++) classes[k] = 'done';
        classes[i] = 'new-head';
        classes[j] = 'new-head';
        push({
          classes: classes,
          pointers: pointers,
          hud: { label: '答案', value: '[' + i + ', ' + j + ']' },
          line: [5, 6],
          explain: 'nums[' + i + '] + nums[' + j + '] = ' + nums[i] + ' + ' + nums[j] + ' = ' + sum +
            ' == target，命中唯一答案，返回 <code>[' + i + ', ' + j + ']</code>。'
        });
        return states;
      }

      const classes = {};
      for (let k = 0; k < i; k++) classes[k] = 'done';
      classes[i] = 'active';
      classes[j] = 'ahead';
      push({
        classes: classes,
        pointers: pointers,
        hud: { label: 'nums[i] + nums[j]', value: sum + ' ≠ ' + target },
        line: [4, 5],
        explain: '检查数对 (' + i + ', ' + j + ')：' + nums[i] + ' + ' + nums[j] + ' = ' + sum +
          ' ≠ ' + target + '，继续枚举。'
      });
    }
  }

  const finalClasses = {};
  for (let k = 0; k < n; k++) finalClasses[k] = 'done';
  push({
    classes: finalClasses,
    pointers: [ptr('i', 'i = ?', 'left', null), ptr('j', 'j = ?', 'right', null)],
    hud: { label: '结果', value: '[]' },
    line: [10],
    explain: '所有数对检查完毕仍未命中，返回空数组（题目保证存在唯一答案，实际不会走到这里）。'
  });

  return states;
}

function buildHash(item) {
  const nums = item.nums;
  const n = nums.length;
  const xs = xsFor(n);
  const target = item.target;
  const states = [];
  const seen = new Map();
  const placed = new Set();

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      nodes['n' + k] = { x: xs[k], y: Y, state: classes[k] || 'idle' };
    }
    return nodes;
  }

  function ptrI(index) {
    if (index == null) {
      return { key: 'i', text: 'i = ?', cls: 'curr', node: null, unboundX: 91, yRef: 'n' + (n - 1) };
    }
    return { key: 'i', text: 'i = ' + index, cls: 'curr', node: 'n' + index };
  }

  function mapData(hitKey, freshKey) {
    const entries = [];
    seen.forEach(function (index, key) {
      const entry = { key: String(key), value: String(index) };
      if (hitKey != null && key === hitKey) entry.state = 'hit';
      else if (freshKey != null && key === freshKey) entry.state = 'fresh';
      entries.push(entry);
    });
    return { title: '哈希表 seen（值 → 下标）', entries: entries };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.classes),
      edges: [],
      pointers: [ptrI(opts.i)],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: opts.map
    });
  }

  const initClasses = {};
  initClasses[0] = 'active';
  push({
    classes: initClasses,
    i: 0,
    map: { title: '哈希表 seen（值 → 下标）', entries: [] },
    hud: { label: '已入表', value: '0' },
    line: [3, 4],
    explain: '初始化：创建哈希表 <code>seen</code>，<code>i = 0</code>。一次遍历中，先查补数，再入表。'
  });

  for (let i = 0; i < n; i++) {
    const need = target - nums[i];
    const hit = seen.has(need);
    const partner = hit ? seen.get(need) : null;

    const baseClasses = {};
    placed.forEach(function (idx) { baseClasses[idx] = 'done'; });

    if (hit) {
      const classes = Object.assign({}, baseClasses);
      classes[partner] = 'new-head';
      classes[i] = 'new-head';
      push({
        classes: classes,
        i: i,
        map: mapData(need, null),
        hud: { label: 'need', value: target + ' - ' + nums[i] + ' = ' + need },
        line: [5, 6],
        explain: 'i = ' + i + '：need = target - nums[' + i + '] = ' + target + ' - ' + nums[i] + ' = ' + need +
          '，哈希表中存在 need（下标 ' + partner + '），命中。'
      });
      push({
        classes: classes,
        i: i,
        map: mapData(need, null),
        hud: { label: '答案', value: '[' + partner + ', ' + i + ']' },
        line: [7],
        explain: '返回 <code>[seen.get(need), i] = [' + partner + ', ' + i + ']</code>，即 nums[' + partner +
          '] + nums[' + i + '] = ' + target + '。'
      });
      return states;
    }

    const classes = Object.assign({}, baseClasses);
    classes[i] = 'active';
    push({
      classes: classes,
      i: i,
      map: mapData(null, null),
      hud: { label: 'need', value: target + ' - ' + nums[i] + ' = ' + need },
      line: [5, 6],
      explain: 'i = ' + i + '：need = target - nums[' + i + '] = ' + need + '，哈希表中没有 need，当前元素还不能配对。'
    });

    seen.set(nums[i], i);
    placed.add(i);
    const putClasses = {};
    placed.forEach(function (idx) { putClasses[idx] = 'done'; });
    putClasses[i] = 'active';
    push({
      classes: putClasses,
      i: i,
      map: mapData(null, nums[i]),
      hud: { label: '已入表', value: String(seen.size) },
      line: [9],
      explain: '把 <code>' + nums[i] + ' → ' + i + '</code> 存进哈希表，后续元素查表时就能直接拿到这个下标。'
    });
  }

  const finalClasses = {};
  for (let k = 0; k < n; k++) finalClasses[k] = 'done';
  push({
    classes: finalClasses,
    i: null,
    map: mapData(null, null),
    hud: { label: '结果', value: '[]' },
    line: [11],
    explain: '遍历结束仍未找到答案，返回空数组（题目保证存在唯一答案，实际不会走到这里）。'
  });

  return states;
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

function makeHashCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildHash(item)
  };
}

export default {
  id: 1,
  slug: 'two-sum',
  title: '两数之和',
  englishTitle: 'Two Sum',
  difficulty: '简单',
  tags: ['数组', '哈希表'],
  example: {
    input: 'nums = [2,7,11,15], target = 9',
    output: '[0, 1]'
  },
  solutions: [
    {
      id: 'brute-force',
      num: '01',
      tabLabel: '暴力枚举',
      tabSmall: 'O(n²)',
      title: '双重循环暴力枚举',
      sub: '固定 i / 枚举 j / 检查两数之和',
      file: '方法一 / brute force',
      time: 'O(n²)',
      space: 'O(1)',
      idea: '固定 i，枚举 j > i，检查 nums[i] + nums[j] 是否等于 target。',
      speed: 860,
      legend: [{ kind: 'chip match', label: '答案下标' }],
      code: CODE_BRUTE,
      cases: CASES.map(makeBruteCase)
    },
    {
      id: 'hash-map',
      num: '02',
      tabLabel: '哈希表',
      tabSmall: 'O(n)',
      title: '哈希表一次遍历',
      sub: '边遍历边查表 / 空间换时间',
      file: '方法二 / HashMap',
      time: 'O(n)',
      space: 'O(n)',
      idea: '遍历时先查 target - nums[i] 是否已入表，命中即返回，否则把当前值入表。',
      speed: 920,
      legend: [
        { kind: 'chip fresh', label: '新入表' },
        { kind: 'chip hit', label: '命中 need' }
      ],
      code: CODE_HASH,
      cases: CASES.map(makeHashCase)
    }
  ]
};
