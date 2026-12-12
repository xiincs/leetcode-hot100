const CASES = [
  {
    label: '示例 1',
    nums: [1, 2, 3],
    output: '[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]'
  },
  {
    label: '示例 2',
    nums: [0, 1],
    output: '[[0,1],[1,0]]'
  },
  {
    label: '示例 3',
    nums: [1],
    output: '[[1]]'
  }
];

const USED_CODE = [
  'class Solution {',
  '    private List<List<Integer>> res = new ArrayList<>();',
  '    private List<Integer> path = new ArrayList<>();',
  '',
  '    public List<List<Integer>> permute(int[] nums) {',
  '        boolean[] used = new boolean[nums.length];',
  '        dfs(nums, used);',
  '        return res;',
  '    }',
  '',
  '    private void dfs(int[] nums, boolean[] used) {',
  '        if (path.size() == nums.length) {',
  '            res.add(new ArrayList<>(path));',
  '            return;',
  '        }',
  '        for (int i = 0; i < nums.length; i++) {',
  '            if (used[i]) continue;',
  '            used[i] = true;',
  '            path.add(nums[i]);',
  '            dfs(nums, used);',
  '            path.remove(path.size() - 1);',
  '            used[i] = false;',
  '        }',
  '    }',
  '}'
];

const SWAP_CODE = [
  'class Solution {',
  '    public List<List<Integer>> permute(int[] nums) {',
  '        List<List<Integer>> res = new ArrayList<>();',
  '        backtrack(nums, 0, res);',
  '        return res;',
  '    }',
  '',
  '    private void backtrack(int[] nums, int first, List<List<Integer>> res) {',
  '        if (first == nums.length) {',
  '            List<Integer> perm = new ArrayList<>();',
  '            for (int num : nums) {',
  '                perm.add(num);',
  '            }',
  '            res.add(perm);',
  '            return;',
  '        }',
  '        for (int i = first; i < nums.length; i++) {',
  '            swap(nums, first, i);',
  '            backtrack(nums, first + 1, res);',
  '            swap(nums, first, i);',
  '        }',
  '    }',
  '',
  '    private void swap(int[] nums, int a, int b) {',
  '        int tmp = nums[a];',
  '        nums[a] = nums[b];',
  '        nums[b] = tmp;',
  '    }',
  '}'
];

function factorial(n) {
  let out = 1;
  for (let k = 2; k <= n; k++) out *= k;
  return out;
}

function inputText(item) {
  return 'nums = [' + item.nums.join(',') + ']';
}

function arrayXs(n) {
  if (n === 1) return [50];
  const step = Math.min(16, 56 / (n - 1));
  const start = 50 - (step * (n - 1)) / 2;
  const xs = [];
  for (let k = 0; k < n; k++) xs.push(start + step * k);
  return xs;
}

function makeUsedScene(item) {
  return {
    type: 'array',
    nodes: item.nums.map(function (value, index) {
      return { id: 'n' + index, value: value, index: index, cell: true };
    })
  };
}

function makeSwapScene(item) {
  return {
    type: 'array',
    nodes: item.nums.map(function (value, index) {
      return { id: 'n' + index, value: value, cell: true };
    })
  };
}

/* ───────────────── 方法一：used 数组 + 回溯 ───────────────── */

function buildUsed(item) {
  const nums = item.nums;
  const n = nums.length;
  const total = factorial(n);
  const xs = arrayXs(n);
  const Y = 44;
  const states = [];
  const used = new Array(n).fill(false);
  const path = [];
  const stack = [];
  const res = [];
  let collected = 0;

  function pathValues() {
    return path.map(function (idx) { return nums[idx]; });
  }

  function nodeStates(mode, activeIndex) {
    const nodes = {};
    for (let i = 0; i < n; i++) {
      let state = 'idle';
      if (used[i]) state = 'done';
      if (mode === 'base' || mode === 'final') state = 'done new-head';
      if (i === activeIndex) state = 'done active';
      nodes['n' + i] = { x: xs[i], y: Y, state: state };
    }
    return nodes;
  }

  function makeMap(mode) {
    if (mode === 'final' && res.length > 0 && res.length <= 8) {
      return {
        title: 'res（全部排列）',
        entries: res.map(function (perm, index) {
          return {
            key: 'res[' + index + ']',
            value: '[' + perm.join(',') + ']',
            state: 'hit'
          };
        })
      };
    }
    const entries = path.map(function (idx, depth) {
      const entry = { key: 'path[' + depth + ']', value: String(nums[idx]) };
      if (mode === 'base') entry.state = 'hit';
      else if (mode === 'choose' && depth === path.length - 1) entry.state = 'fresh';
      return entry;
    });
    return { title: 'path（正在构建的排列）', entries: entries };
  }

  function makeFrames(mode) {
    return stack.map(function (snapshot, depth) {
      const values = snapshot.map(function (idx) { return nums[idx]; });
      const isLast = depth === stack.length - 1;
      let status = 'waiting';
      if (isLast) status = mode === 'base' ? 'base' : 'active';
      return {
        key: 'f' + depth,
        name: 'dfs(' + depth + ')',
        sub: 'path=[' + values.join(',') + ']',
        status: status
      };
    });
  }

  function push(opts) {
    states.push({
      nodes: nodeStates(opts.mode, opts.active),
      edges: [],
      pointers: opts.pointer ? [opts.pointer] : [],
      frames: makeFrames(opts.mode),
      hud: { label: '已收集排列', value: collected + ' / ' + total },
      line: opts.line,
      explain: opts.explain,
      map: makeMap(opts.mode)
    });
  }

  push({
    mode: 'initial',
    line: [5, 6],
    explain: '初始化：<code>res</code> 保存所有排列，<code>path</code> 保存正在构建的排列；' +
      '<code>used[i]</code> 标记数字 <code>nums[i]</code> 是否已经选过。'
  });

  function dfs(depth) {
    stack.push(path.slice());

    if (path.length === n) {
      collected += 1;
      res.push(pathValues());
      push({
        mode: 'base',
        line: [12, 13, 14],
        explain: 'path 的长度已经等于 ' + n + '，凑成一个完整排列 <code>[' + pathValues().join(',') +
          ']</code>，复制一份加入 <code>res</code>（第 ' + collected + ' 个）。'
      });
      stack.pop();
      return;
    }

    push({
      mode: 'entry',
      line: depth === 0 ? [7, 11, 12] : [11, 12],
      explain: '进入 <code>dfs</code> 第 ' + depth + ' 层：path 里已有 ' + path.length +
        ' 个数，还差 ' + (n - path.length) + ' 个，继续从没用过的数字里挑。'
    });

    for (let i = 0; i < n; i++) {
      if (used[i]) continue;

      const skipped = [];
      for (let j = 0; j < i; j++) {
        if (used[j]) skipped.push(j);
      }

      used[i] = true;
      path.push(i);
      const values = pathValues();
      const skipText = skipped.length
        ? '本轮 <code>i = ' + skipped.join('、') + '</code> 已经被用过，直接跳过；'
        : '';

      push({
        mode: 'choose',
        active: i,
        pointer: { key: 'i', text: 'i = ' + i, cls: 'curr', node: 'n' + i },
        line: [17, 18, 19, 20],
        explain: skipText + '选择 <code>i = ' + i + '</code>：<code>used[' + i + '] = true</code>，' +
          '<code>path.add(nums[' + i + '] = ' + nums[i] + ')</code>，path 变为 <code>[' + values.join(',') + ']</code>。'
      });

      dfs(depth + 1);

      path.pop();
      used[i] = false;
      push({
        mode: 'back',
        pointer: { key: 'i', text: '撤销 ' + nums[i], cls: 'prev', node: 'n' + i },
        line: [20, 21, 22],
        explain: '递归返回后回溯：把 <code>' + nums[i] + '</code> 从 path 末尾移除，并令 <code>used[' + i +
          '] = false</code>，本层继续尝试下一个数字。'
      });
    }

    stack.pop();
  }

  dfs(0);

  push({
    mode: 'final',
    line: [8],
    explain: '所有分支都遍历完毕，一共收集到 ' + total + ' 个排列，返回 <code>res</code>。'
  });

  return states;
}

/* ───────────────── 方法二：原地交换 + 回溯 ───────────────── */

function buildSwap(item) {
  const nums = item.nums;
  const n = nums.length;
  const total = factorial(n);
  const xs = arrayXs(n);
  const Y = 48;
  const states = [];
  const order = [];
  for (let k = 0; k < n; k++) order.push(k);
  const stack = [];
  let collected = 0;

  function slotOf(k) {
    return order.indexOf(k);
  }

  function orderValues() {
    return order.map(function (idx) { return nums[idx]; });
  }

  function valueAtSlot(slot) {
    return nums[order[slot]];
  }

  function nodeStates(first, iSlot, mode) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      const slot = slotOf(k);
      let state = 'idle';
      if (mode === 'base' || mode === 'final') {
        state = 'done new-head';
      } else if (slot < first) {
        state = 'done';
      } else if (slot === first) {
        state = 'active';
      } else if (iSlot != null && slot === iSlot) {
        state = 'ahead';
      }
      nodes['n' + k] = { x: xs[slot], y: Y, state: state };
    }
    return nodes;
  }

  function makePointers(first, iSlot) {
    const out = [];
    if (first < n) {
      out.push({ key: 'first', text: 'first = ' + first, cls: 'left', node: 'n' + order[first] });
    }
    if (iSlot != null && iSlot < n) {
      out.push({ key: 'i', text: 'i = ' + iSlot, cls: 'right', node: 'n' + order[iSlot] });
    }
    return out;
  }

  function makeFrames(mode) {
    return stack.map(function (firstValue, depth) {
      const prefix = order.slice(0, firstValue).map(function (idx) { return nums[idx]; });
      const isLast = depth === stack.length - 1;
      let status = 'waiting';
      if (isLast) status = mode === 'base' ? 'base' : 'active';
      return {
        key: 'f' + depth,
        name: 'bt(' + firstValue + ')',
        sub: '[' + prefix.join(',') + ']',
        status: status
      };
    });
  }

  function push(opts) {
    states.push({
      nodes: nodeStates(opts.first, opts.iSlot, opts.mode),
      edges: [],
      pointers: makePointers(opts.first, opts.iSlot),
      frames: makeFrames(opts.mode),
      hud: { label: '已收集排列', value: collected + ' / ' + total },
      line: opts.line,
      explain: opts.explain
    });
  }

  function swapSlots(a, b) {
    const tmp = order[a];
    order[a] = order[b];
    order[b] = tmp;
  }

  push({
    first: 0,
    iSlot: null,
    mode: 'initial',
    line: [3, 4],
    explain: '初始化：<code>res</code> 保存答案，从第 0 位开始递归。当前数组为 <code>[' +
      orderValues().join(',') + ']</code>。'
  });

  function bt(first) {
    stack.push(first);

    if (first === n) {
      collected += 1;
      push({
        first: n,
        iSlot: null,
        mode: 'base',
        line: [9, 10, 11, 12, 13, 14],
        explain: '<code>first == nums.length</code>：数组已经是完整排列 <code>[' + orderValues().join(',') +
          ']</code>，复制一份加入 <code>res</code>（第 ' + collected + ' 个）。'
      });
      stack.pop();
      return;
    }

    for (let i = first; i < n; i++) {
      if (i === first) {
        push({
          first: first,
          iSlot: i,
          mode: 'select',
          line: [17, 18, 19],
          explain: '<code>i = first = ' + first + '</code>：自己和自己交换，相当于把 ' + valueAtSlot(first) +
            ' 固定在第 ' + first + ' 位，直接进入下一层。'
        });
        bt(first + 1);
        continue;
      }

      push({
        first: first,
        iSlot: i,
        mode: 'pre',
        line: [17],
        explain: '本轮 <code>i = ' + i + '</code>：准备交换第 ' + first + ' 位的 <code>' + valueAtSlot(first) +
          '</code> 和第 ' + i + ' 位的 <code>' + valueAtSlot(i) + '</code>。'
      });

      swapSlots(first, i);
      push({
        first: first,
        iSlot: i,
        mode: 'swapped',
        line: [18, 19],
        explain: '交换后数组变成 <code>[' + orderValues().join(',') + ']</code>，第 ' + first +
          ' 位固定为 <code>' + valueAtSlot(first) + '</code>，递归处理第 ' + (first + 1) + ' 位。'
      });

      bt(first + 1);

      swapSlots(first, i);
      push({
        first: first,
        iSlot: i,
        mode: 'restored',
        line: [20],
        explain: '下一层返回后交换回来，数组恢复为 <code>[' + orderValues().join(',') +
          ']</code>，继续尝试下一个 <code>i</code>。'
      });
    }

    stack.pop();
  }

  bt(0);

  push({
    first: n,
    iSlot: null,
    mode: 'final',
    line: [5],
    explain: '所有交换分支都走完了，一共收集到 ' + total + ' 个排列，返回 <code>res</code>。'
  });

  return states;
}

function makeUsedCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeUsedScene(item),
    states: buildUsed(item)
  };
}

function makeSwapCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeSwapScene(item),
    states: buildSwap(item)
  };
}

export default {
  id: 46,
  slug: 'permutations',
  title: '全排列',
  englishTitle: 'Permutations',
  difficulty: '中等',
  tags: ['回溯', '数组'],
  example: {
    input: 'nums = [1,2,3]',
    output: '[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]'
  },
  solutions: [
    {
      id: 'used',
      num: '01',
      tabLabel: '回溯标记',
      tabSmall: 'used 数组',
      title: '用 used 数组标记已选',
      sub: '维护 path / 选完一个就回溯',
      file: '方法一 / used 标记',
      time: 'O(n × n!)',
      space: 'O(n)',
      idea: '按层递归，每次从未使用的数字里挑一个放进 path；凑满 n 个就记录答案，然后回溯撤销选择。',
      speed: 680,
      legend: [
        { kind: 'chip done', label: '已选入 path' },
        { kind: 'chip fresh', label: '当前选择' },
        { kind: 'chip match', label: '完成一个排列' }
      ],
      code: USED_CODE,
      cases: CASES.map(makeUsedCase)
    },
    {
      id: 'swap',
      num: '02',
      tabLabel: '交换回溯',
      tabSmall: '原地交换',
      title: '原地交换构造排列',
      sub: '把每个数字换到 first 位 / 递归后换回',
      file: '方法二 / 交换回溯',
      time: 'O(n × n!)',
      space: 'O(n)',
      idea: '第 first 位依次和后面每个位置交换，固定前缀后递归；返回时再换回来，原地枚举全部排列。',
      speed: 700,
      legend: [
        { kind: 'chip done', label: '已固定前缀' },
        { kind: 'chip fresh', label: '当前交换位' },
        { kind: 'chip match', label: '完成排列' }
      ],
      code: SWAP_CODE,
      cases: CASES.map(makeSwapCase)
    }
  ]
};
