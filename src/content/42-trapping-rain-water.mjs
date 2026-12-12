const BASELINE = 74;
const TOP_RESERVE = 18;

const CASES = [
  { label: '示例 1', heights: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1], output: '6' },
  { label: '示例 2', heights: [4, 2, 0, 3, 2, 5], output: '9' }
];

const CODE_TWO_POINTERS = [
  'class Solution {',
  '    public int trap(int[] height) {',
  '        int left = 0, right = height.length - 1;',
  '        int leftMax = 0, rightMax = 0;',
  '        int water = 0;',
  '        while (left < right) {',
  '            leftMax = Math.max(leftMax, height[left]);',
  '            rightMax = Math.max(rightMax, height[right]);',
  '            if (leftMax < rightMax) {',
  '                water += leftMax - height[left];',
  '                left++;',
  '            } else {',
  '                water += rightMax - height[right];',
  '                right--;',
  '            }',
  '        }',
  '        return water;',
  '    }',
  '}'
];

const CODE_DP = [
  'class Solution {',
  '    public int trap(int[] height) {',
  '        int n = height.length;',
  '        int water = 0;',
  '        int[] leftMax = new int[n];',
  '        int[] rightMax = new int[n];',
  '        leftMax[0] = height[0];',
  '        for (int i = 1; i < n; i++) {',
  '            leftMax[i] = Math.max(leftMax[i - 1], height[i]);',
  '        }',
  '        rightMax[n - 1] = height[n - 1];',
  '        for (int i = n - 2; i >= 0; i--) {',
  '            rightMax[i] = Math.max(rightMax[i + 1], height[i]);',
  '        }',
  '        for (int i = 0; i < n; i++) {',
  '            water += Math.min(leftMax[i], rightMax[i]) - height[i];',
  '        }',
  '        return water;',
  '    }',
  '}'
];

const CODE_STACK = [
  'class Solution {',
  '    public int trap(int[] height) {',
  '        int water = 0;',
  '        Deque<Integer> stack = new ArrayDeque<>();',
  '        for (int i = 0; i < height.length; i++) {',
  '            while (!stack.isEmpty() && height[i] > height[stack.peek()]) {',
  '                int bottom = stack.pop();',
  '                if (stack.isEmpty()) {',
  '                    break;',
  '                }',
  '                int left = stack.peek();',
  '                int width = i - left - 1;',
  '                int h = Math.min(height[left], height[i]) - height[bottom];',
  '                water += width * h;',
  '            }',
  '            stack.push(i);',
  '        }',
  '        return water;',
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

function barStepFor(count) {
  return count <= 1 ? 76 : 76 / (count - 1);
}

function barWidthFor(count) {
  if (count <= 1) return 18;
  return Math.min(14, barStepFor(count) * 0.82);
}

function waterWidthFor(count) {
  if (count <= 1) return 18;
  return barStepFor(count) * 1.03;
}

function inputText(item) {
  return 'height = [' + item.heights.join(',') + ']';
}

function makeScene(item) {
  return {
    type: 'bars',
    baseline: BASELINE,
    topReserve: TOP_RESERVE,
    barWidth: barWidthFor(item.heights.length),
    waterWidth: waterWidthFor(item.heights.length),
    nodes: item.heights.map(function (value, index) {
      return { id: 'b' + index, value: value, index: index };
    }),
    rowLabels: []
  };
}

/* ───────────────── 方法一：双指针 ───────────────── */

function buildTwoPointers(item) {
  const heights = item.heights;
  const n = heights.length;
  const xs = xsFor(n);
  const states = [];
  const levels = new Array(n).fill(0);
  let left = 0;
  let right = n - 1;
  let leftMax = 0;
  let rightMax = 0;
  let water = 0;

  function makeNodes(activeIndexes, freshIndex) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      let state = 'idle';
      if (k < left || k > right) state = 'done';
      if (k === freshIndex) state = 'done new-head';
      if (activeIndexes.indexOf(k) !== -1) state = 'active';
      nodes['b' + k] = { x: xs[k], y: 0, state: state };
    }
    return nodes;
  }

  function ptr(key, text, cls, index) {
    if (index == null) {
      return { key: key, text: text, cls: cls, node: null, unboundX: 4, yPct: BASELINE };
    }
    return { key: key, text: text, cls: cls, node: 'b' + index };
  }

  function waterMap() {
    const out = {};
    for (let k = 0; k < n; k++) {
      if (levels[k] > 0) out['b' + k] = levels[k];
    }
    return out;
  }

  function maxMap(freshKeys) {
    const entries = [
      { key: 'leftMax', value: String(leftMax) },
      { key: 'rightMax', value: String(rightMax) }
    ];
    if (freshKeys) {
      entries.forEach(function (entry) {
        if (freshKeys.indexOf(entry.key) !== -1) entry.state = 'fresh';
      });
    }
    return { title: '两侧最高柱（短板决定水位）', entries: entries };
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.active || [], options.fresh),
      edges: [],
      pointers: options.pointers,
      frames: [],
      hud: options.hud || { label: '已接雨水', value: String(water) },
      line: options.line,
      explain: options.explain,
      water: waterMap(),
      map: maxMap(options.freshMax)
    });
  }

  push({
    active: [0, n - 1],
    pointers: [
      ptr('left', 'left = 0', 'left', 0),
      ptr('right', 'right = ' + (n - 1), 'right', n - 1)
    ],
    hud: { label: '已接雨水', value: '0' },
    line: [3, 4, 5],
    explain: '初始化：<code>left</code> 指向最左柱，<code>right</code> 指向最右柱；<code>leftMax</code>、<code>rightMax</code> 记录两侧已见过的最高柱，<code>water</code> 统计接水量。'
  });

  while (left < right) {
    const hLeft = heights[left];
    const hRight = heights[right];
    const prevLeftMax = leftMax;
    const prevRightMax = rightMax;
    leftMax = Math.max(leftMax, hLeft);
    rightMax = Math.max(rightMax, hRight);

    push({
      active: [left, right],
      pointers: [
        ptr('left', 'left = ' + left, 'left', left),
        ptr('right', 'right = ' + right, 'right', right)
      ],
      line: [7, 8],
      freshMax: ['leftMax', 'rightMax'],
      explain: '更新两侧最高柱：leftMax = max(' + prevLeftMax + ', ' + hLeft + ') = <code>' + leftMax +
        '</code>，rightMax = max(' + prevRightMax + ', ' + hRight + ') = <code>' + rightMax + '</code>。'
    });

    const useLeft = leftMax < rightMax;
    const filledIndex = useLeft ? left : right;
    const level = useLeft ? leftMax : rightMax;
    const added = level - heights[filledIndex];
    water += added;
    levels[filledIndex] = level;
    if (useLeft) left++;
    else right--;

    push({
      active: [left, right],
      fresh: filledIndex,
      pointers: [
        ptr('left', 'left = ' + left, 'left', left),
        ptr('right', 'right = ' + right, 'right', right)
      ],
      line: useLeft ? [9, 10, 11] : [9, 13, 14],
      explain: (useLeft
        ? 'leftMax < rightMax，左侧是短板：第 ' + filledIndex + ' 列水位 = leftMax = <code>' + level +
          '</code>，接水 ' + level + ' - ' + heights[filledIndex] + ' = <code>' + added + '</code>，left 右移。'
        : 'rightMax ≤ leftMax，右侧是短板：第 ' + filledIndex + ' 列水位 = rightMax = <code>' + level +
          '</code>，接水 ' + level + ' - ' + heights[filledIndex] + ' = <code>' + added + '</code>，right 左移。')
    });
  }

  push({
    active: [left],
    pointers: [
      ptr('left', 'left = ' + left, 'left', left),
      ptr('right', 'right = ' + right, 'right', right)
    ],
    hud: { label: '答案', value: String(water) },
    line: [17],
    explain: 'left 与 right 在最高柱（下标 ' + left + '）处相遇，循环结束；所有列的水位都已结算，共接 <code>' +
      water + '</code> 单位雨水。'
  });

  return states;
}

/* ───────────────── 方法二：动态规划预处理 ───────────────── */

function buildDp(item) {
  const heights = item.heights;
  const n = heights.length;
  const xs = xsFor(n);
  const states = [];
  const leftMax = new Array(n).fill(null);
  const rightMax = new Array(n).fill(null);
  const levels = new Array(n).fill(0);
  const amount = new Array(n).fill(null);
  let water = 0;

  function makeNodes(active, doneSet) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      let state = 'idle';
      if (doneSet && doneSet.has(k)) state = 'done';
      if (k === active) state = 'active';
      nodes['b' + k] = { x: xs[k], y: 0, state: state };
    }
    return nodes;
  }

  function ptrI(index) {
    if (index == null) {
      return { key: 'i', text: 'i = 结束', cls: 'curr', node: null, unboundX: 94, yPct: BASELINE };
    }
    return { key: 'i', text: 'i = ' + index, cls: 'curr', node: 'b' + index };
  }

  function waterMap() {
    const out = {};
    for (let k = 0; k < n; k++) {
      if (levels[k] > 0) out['b' + k] = levels[k];
    }
    return out;
  }

  function arrMap(arr, freshIndex, title) {
    const entries = [];
    for (let k = 0; k < n; k++) {
      if (arr[k] == null) continue;
      const entry = { key: String(k), value: String(arr[k]) };
      if (k === freshIndex) entry.state = 'fresh';
      entries.push(entry);
    }
    return { title: title, entries: entries };
  }

  function waterEntries(freshIndex) {
    const entries = [];
    for (let k = 0; k < n; k++) {
      if (amount[k] == null) continue;
      const entry = { key: String(k), value: String(amount[k]) };
      if (k === freshIndex) entry.state = 'fresh';
      entries.push(entry);
    }
    return entries;
  }

  function pushState(options) {
    states.push({
      nodes: makeNodes(options.active, options.doneSet),
      edges: [],
      pointers: options.i == null ? [] : [ptrI(options.i)],
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain,
      water: waterMap(),
      map: options.map
    });
  }

  leftMax[0] = heights[0];
  const leftDone = new Set([0]);
  pushState({
    active: 0,
    doneSet: leftDone,
    i: 0,
    hud: { label: 'leftMax[0]', value: String(leftMax[0]) },
    line: [3, 4, 5, 6, 7],
    map: arrMap(leftMax, 0, 'leftMax[]：下标 → 前缀最大值'),
    explain: '初始化两个数组。<code>leftMax[0] = height[0] = ' + heights[0] +
      '</code>，接下来从第 1 列开始向右递推前缀最大值。'
  });

  for (let i = 1; i < n; i++) {
    leftMax[i] = Math.max(leftMax[i - 1], heights[i]);
    leftDone.add(i);
    pushState({
      active: i,
      doneSet: leftDone,
      i: i,
      hud: { label: 'leftMax[' + i + ']', value: String(leftMax[i]) },
      line: [8, 9],
      map: arrMap(leftMax, i, 'leftMax[]：下标 → 前缀最大值'),
      explain: 'leftMax[' + i + '] = max(leftMax[' + (i - 1) + '] = ' + leftMax[i - 1] + ', height[' + i +
        '] = ' + heights[i] + ') = <code>' + leftMax[i] + '</code>。'
    });
  }

  rightMax[n - 1] = heights[n - 1];
  const rightDone = new Set([n - 1]);
  pushState({
    active: n - 1,
    doneSet: rightDone,
    i: n - 1,
    hud: { label: 'rightMax[' + (n - 1) + ']', value: String(rightMax[n - 1]) },
    line: [11],
    map: arrMap(rightMax, n - 1, 'rightMax[]：下标 → 后缀最大值'),
    explain: '再预处理后缀最大值：<code>rightMax[n - 1] = height[n - 1] = ' + heights[n - 1] +
      '</code>，接下来从右往左递推。'
  });

  for (let i = n - 2; i >= 0; i--) {
    rightMax[i] = Math.max(rightMax[i + 1], heights[i]);
    rightDone.add(i);
    pushState({
      active: i,
      doneSet: rightDone,
      i: i,
      hud: { label: 'rightMax[' + i + ']', value: String(rightMax[i]) },
      line: [12, 13],
      map: arrMap(rightMax, i, 'rightMax[]：下标 → 后缀最大值'),
      explain: 'rightMax[' + i + '] = max(rightMax[' + (i + 1) + '] = ' + rightMax[i + 1] + ', height[' + i +
        '] = ' + heights[i] + ') = <code>' + rightMax[i] + '</code>。'
    });
  }

  const waterDone = new Set();
  for (let i = 0; i < n; i++) {
    const level = Math.min(leftMax[i], rightMax[i]);
    const added = level - heights[i];
    levels[i] = level;
    amount[i] = added;
    water += added;
    waterDone.add(i);
    pushState({
      active: i,
      doneSet: waterDone,
      i: i,
      hud: { label: '已接雨水', value: String(water) },
      line: [15, 16],
      map: {
        title: '每个位置的接水量（min(leftMax, rightMax) - height）',
        entries: waterEntries(i)
      },
      explain: '第 ' + i + ' 列：水位 = min(leftMax = ' + leftMax[i] + ', rightMax = ' + rightMax[i] +
        ') = <code>' + level + '</code>，接水 ' + level + ' - height[' + i + '](' + heights[i] + ') = <code>' +
        added + '</code>，累计 water = <code>' + water + '</code>。'
    });
  }

  const finalNodes = {};
  for (let k = 0; k < n; k++) {
    finalNodes['b' + k] = { x: xs[k], y: 0, state: 'done' };
  }
  states.push({
    nodes: finalNodes,
    edges: [],
    pointers: [],
    frames: [],
    hud: { label: '答案', value: String(water) },
    line: [18],
    explain: '所有位置结算完毕。每列能接的水 = <code>min(leftMax, rightMax) - height</code>，总和为 <code>' +
      water + '</code>。',
    water: waterMap(),
    map: {
      title: '每个位置的接水量（min(leftMax, rightMax) - height）',
      entries: waterEntries(null)
    }
  });

  return states;
}

/* ───────────────── 方法三：单调栈 ───────────────── */

function buildStack(item) {
  const heights = item.heights;
  const n = heights.length;
  const xs = xsFor(n);
  const states = [];
  const stack = [];
  const levels = new Array(n).fill(0);
  let water = 0;

  function makeNodes(active, popped) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      let state = 'idle';
      if (stack.indexOf(k) !== -1) state = 'ahead';
      if (k === popped) state = 'new-head';
      if (k === active) state = 'active';
      nodes['b' + k] = { x: xs[k], y: 0, state: state };
    }
    return nodes;
  }

  function ptrI(index) {
    if (index == null) {
      return { key: 'i', text: 'i = ' + n, cls: 'curr', node: null, unboundX: 94, yPct: BASELINE };
    }
    return { key: 'i', text: 'i = ' + index, cls: 'curr', node: 'b' + index };
  }

  function ptrLeft(index) {
    if (index == null) {
      return { key: 'left', text: '左墙 = 无', cls: 'left', node: null, unboundX: 4, yPct: BASELINE };
    }
    return { key: 'left', text: '左墙 = ' + index, cls: 'left', node: 'b' + index };
  }

  function waterMap() {
    const out = {};
    for (let k = 0; k < n; k++) {
      if (levels[k] > 0) out['b' + k] = levels[k];
    }
    return out;
  }

  function stackMap(freshIndex, hitIndex) {
    const entries = stack.map(function (index) {
      const entry = { key: '下标 ' + index, value: '高 ' + heights[index] };
      if (freshIndex === index) entry.state = 'fresh';
      else if (hitIndex === index) entry.state = 'hit';
      return entry;
    });
    return { title: '单调栈（底 → 顶，柱高递减）', entries: entries };
  }

  function pushState(options) {
    states.push({
      nodes: makeNodes(options.active, options.popped),
      edges: [],
      pointers: options.pointers || [],
      frames: [],
      hud: options.hud || { label: '已接雨水', value: String(water) },
      line: options.line,
      explain: options.explain,
      water: waterMap(),
      map: options.map
    });
  }

  pushState({
    active: null,
    line: [3, 4, 5],
    map: stackMap(null, null),
    explain: '初始化：<code>water = 0</code>，单调栈为空。栈中保存下标，柱高从栈底到栈顶递减；遇到更高的柱子时，栈顶谷底就能围出一层水。'
  });

  for (let i = 0; i < n; i++) {
    const cur = heights[i];

    pushState({
      active: i,
      pointers: [ptrI(i)],
      line: [5, 6],
      map: stackMap(null, null),
      explain: 'i = ' + i + '：当前柱高 <code>' + cur + '</code>' +
        (stack.length
          ? '，栈顶下标 ' + stack[stack.length - 1] + ' 的柱高为 <code>' +
            heights[stack[stack.length - 1]] + '</code>。若当前柱子更高，栈顶谷底就能被围住。'
          : '，栈为空，暂时没有可以围水的左墙。')
    });

    while (stack.length && heights[stack[stack.length - 1]] < cur) {
      const bottom = stack.pop();

      if (!stack.length) {
        pushState({
          active: i,
          popped: bottom,
          pointers: [ptrI(i)],
          line: [7, 8, 9],
          map: stackMap(null, null),
          explain: '弹出下标 ' + bottom + '（高 <code>' + heights[bottom] +
            '</code>）后栈为空：左侧没有更高的柱子当墙，这一侧围不住水，跳出 while。'
        });
        break;
      }

      const left = stack[stack.length - 1];
      const width = i - left - 1;
      const level = Math.min(heights[left], cur);
      const layer = level - heights[bottom];
      water += width * layer;
      for (let k = left + 1; k < i; k++) {
        if (levels[k] < level) levels[k] = level;
      }

      pushState({
        active: i,
        popped: bottom,
        pointers: [ptrI(i), ptrLeft(left)],
        line: [11, 12, 13, 14],
        map: stackMap(null, left),
        explain: '弹出谷底 ' + bottom + '：左墙为下标 ' + left + '（高 ' + heights[left] + '）。宽 = ' + i +
          ' - ' + left + ' - 1 = <code>' + width + '</code>，水位 = min(' + heights[left] + ', ' + cur +
          ') = <code>' + level + '</code>，层高 = ' + level + ' - ' + heights[bottom] + ' = <code>' + layer +
          '</code>，新增水 = ' + width + ' × ' + layer + ' = <code>' + (width * layer) + '</code>。'
      });
    }

    stack.push(i);
    pushState({
      active: i,
      pointers: [ptrI(i)],
      line: [16],
      map: stackMap(i, null),
      explain: '把下标 ' + i + ' 压入栈顶。现在栈内柱高从底到顶递减，等待右侧出现更高的柱子来结算。'
    });
  }

  const finalNodes = {};
  for (let k = 0; k < n; k++) {
    finalNodes['b' + k] = { x: xs[k], y: 0, state: 'done' };
  }
  states.push({
    nodes: finalNodes,
    edges: [],
    pointers: [],
    frames: [],
    hud: { label: '答案', value: String(water) },
    line: [18],
    explain: '扫描结束，共接 <code>' + water + '</code> 单位雨水。' +
      (stack.length
        ? '栈中还剩 ' + stack.length + ' 个下标，它们右侧没有更高的柱子，无法再围出水。'
        : ''),
    water: waterMap(),
    map: stackMap(null, null)
  });

  return states;
}

function makeTwoPointersCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildTwoPointers(item)
  };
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

function makeStackCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildStack(item)
  };
}

export default {
  id: 42,
  slug: 'trapping-rain-water',
  title: '接雨水',
  englishTitle: 'Trapping Rain Water',
  difficulty: '困难',
  tags: ['数组', '双指针', '动态规划', '单调栈'],
  example: {
    input: 'height = [0,1,0,2,1,0,1,3,2,1,2,1]',
    output: '6'
  },
  solutions: [
    {
      id: 'two-pointers',
      num: '01',
      tabLabel: '双指针',
      tabSmall: 'O(1)',
      title: '双指针从两端向中间收拢',
      sub: '维护左右最高柱 / 短板一侧先结算',
      file: '方法一 / two pointers',
      time: 'O(n)',
      space: 'O(1)',
      idea: '两侧最高柱较小的一侧，水位已经确定，直接结算该列并移动指针。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '当前指针' },
        { kind: 'chip done', label: '已结算' },
        { kind: 'chip match', label: '刚接到水' },
        { kind: 'chip water', label: '雨水' }
      ],
      code: CODE_TWO_POINTERS,
      cases: CASES.map(makeTwoPointersCase)
    },
    {
      id: 'prefix-suffix',
      num: '02',
      tabLabel: '动态规划',
      tabSmall: 'O(n)',
      title: '预处理左右最高柱',
      sub: '两遍扫描求 leftMax / rightMax / 再累加水量',
      file: '方法二 / prefix & suffix',
      time: 'O(n)',
      space: 'O(n)',
      idea: '先分别求出每个位置左侧、右侧的最高柱，再累加 min(leftMax, rightMax) - height。',
      speed: 920,
      legend: [
        { kind: 'chip fresh', label: '当前下标' },
        { kind: 'chip done', label: '已处理' },
        { kind: 'chip water', label: '雨水' }
      ],
      code: CODE_DP,
      cases: CASES.map(makeDpCase)
    },
    {
      id: 'monotonic-stack',
      num: '03',
      tabLabel: '单调栈',
      tabSmall: 'O(n)',
      title: '单调栈按层接水',
      sub: '柱高递减栈 / 出栈时横向结算',
      file: '方法三 / monotonic stack',
      time: 'O(n)',
      space: 'O(n)',
      idea: '维护柱高递减的下标栈，遇到更高的柱子就弹出谷底，用左墙和当前柱夹出一层水。',
      speed: 950,
      legend: [
        { kind: 'chip fresh', label: '当前柱子' },
        { kind: 'chip ahead', label: '栈中待匹配' },
        { kind: 'chip match', label: '出栈的谷底' },
        { kind: 'chip water', label: '接住的水' }
      ],
      code: CODE_STACK,
      cases: CASES.map(makeStackCase)
    }
  ]
};
