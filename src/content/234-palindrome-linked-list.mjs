const START_X = 15;
const END_X = 85;
const NULL_X = 93;
const Y = 56;
const Y_LIST = 36;
const Y_ARRAY = 72;

const CODE_REVERSE_HALF = [
  'class Solution {',
  '    public boolean isPalindrome(ListNode head) {',
  '        ListNode slow = head, fast = head;',
  '        while (fast != null && fast.next != null) {',
  '            slow = slow.next;',
  '            fast = fast.next.next;',
  '        }',
  '        ListNode prev = null;',
  '        ListNode curr = slow;',
  '        while (curr != null) {',
  '            ListNode next = curr.next;',
  '            curr.next = prev;',
  '            prev = curr;',
  '            curr = next;',
  '        }',
  '        ListNode left = head;',
  '        ListNode right = prev;',
  '        while (right != null) {',
  '            if (left.val != right.val) {',
  '                return false;',
  '            }',
  '            left = left.next;',
  '            right = right.next;',
  '        }',
  '        return true;',
  '    }',
  '}'
];

const CODE_ARRAY = [
  'class Solution {',
  '    public boolean isPalindrome(ListNode head) {',
  '        List<Integer> vals = new ArrayList<>();',
  '        ListNode node = head;',
  '        while (node != null) {',
  '            vals.add(node.val);',
  '            node = node.next;',
  '        }',
  '        int left = 0, right = vals.size() - 1;',
  '        while (left < right) {',
  '            if (!vals.get(left).equals(vals.get(right))) {',
  '                return false;',
  '            }',
  '            left++;',
  '            right--;',
  '        }',
  '        return true;',
  '    }',
  '}'
];

const CASES = [
  { label: '偶数长度', values: [1, 2, 3, 3, 2, 1] },
  { label: '奇数长度', values: [1, 2, 3, 2, 1] }
];

function nodeId(index) {
  return 'n' + (index + 1);
}

function cellId(index) {
  return 'a' + (index + 1);
}

function xsFor(count) {
  if (count <= 1) return [50];
  const step = (END_X - START_X) / (count - 1);
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(START_X + step * i);
  return xs;
}

function buildReverseHalf(values) {
  const n = values.length;
  const xs = xsFor(n);
  const states = [];
  const lastId = nodeId(n - 1);

  let slowIndex = 0;
  let fastIndex = 0;
  const moves = [];
  while (fastIndex + 1 < n) {
    slowIndex += 1;
    fastIndex += 2;
    moves.push({ slow: slowIndex, fast: fastIndex < n ? fastIndex : null });
  }
  const mid = slowIndex;
  const rightSize = n - mid;

  function makeNodes(classes) {
    const nodes = {};
    for (let i = 0; i < n; i++) {
      const id = nodeId(i);
      nodes[id] = {
        x: xs[i],
        y: Y,
        state: (classes && classes[id]) || 'idle'
      };
    }
    return nodes;
  }

  function makeEdges(processedCount) {
    const edges = [];
    for (let i = 0; i < mid; i++) {
      edges.push({ from: nodeId(i), to: nodeId(i + 1), kind: 'fwd' });
    }
    for (let i = mid; i < n - 1; i++) {
      if (i - mid >= processedCount) {
        edges.push({ from: nodeId(i), to: nodeId(i + 1), kind: 'fwd' });
      }
    }
    for (let i = mid + 1; i <= mid + processedCount - 1; i++) {
      edges.push({ from: nodeId(i), to: nodeId(i - 1), kind: 'rev' });
    }
    return edges;
  }

  function processedClasses(processed, extra) {
    const classes = {};
    for (let i = 0; i < processed; i++) {
      classes[nodeId(mid + i)] = 'done';
    }
    if (extra) {
      Object.keys(extra).forEach(function (id) { classes[id] = extra[id]; });
    }
    return classes;
  }

  function nullPtr(key, text, cls) {
    return { key: key, text: text, cls: cls, node: null, unboundX: NULL_X, yRef: lastId };
  }

  function prevPtr(prev) {
    if (prev === null) return nullPtr('prev', 'prev = null', 'prev');
    return { key: 'prev', text: 'prev = ' + values[prev], cls: 'prev', node: nodeId(prev) };
  }

  function currPtr(curr) {
    if (curr === null) return nullPtr('curr', 'curr = null', 'curr');
    return { key: 'curr', text: 'curr = ' + values[curr], cls: 'curr', node: nodeId(curr) };
  }

  function nextPtr(next) {
    if (next === null) return nullPtr('next', 'next = null', 'next');
    return { key: 'next', text: 'next = ' + values[next], cls: 'next', node: nodeId(next) };
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.classes),
      edges: makeEdges(options.processed || 0),
      pointers: options.pointers,
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain
    });
  }

  push({
    pointers: [
      { key: 'slow', text: 'slow = ' + values[0], cls: 'slow', node: nodeId(0) },
      { key: 'fast', text: 'fast = ' + values[0], cls: 'fast', node: nodeId(0) }
    ],
    hud: moves.length
      ? { label: '阶段', value: '寻找中点' }
      : { label: '中点', value: 'slow = 头节点' },
    line: [3],
    explain: moves.length
      ? '初始化：<code>slow</code> 与 <code>fast</code> 都指向头节点。fast 每次走两步，slow 每次走一步。'
      : '链表只有一个节点，slow 就是中点，不需要反转后半段。'
  });

  moves.forEach(function (move, index) {
    const round = index + 1;
    const isLast = round === moves.length;
    const classes = {};
    classes[nodeId(move.slow)] = 'active';
    if (move.fast !== null) classes[nodeId(move.fast)] = 'ahead';

    const fastText = move.fast === null ? 'null' : String(values[move.fast]);
    const pointers = [
      { key: 'slow', text: 'slow = ' + values[move.slow], cls: 'slow', node: nodeId(move.slow) },
      move.fast === null
        ? nullPtr('fast', 'fast = null', 'fast')
        : { key: 'fast', text: 'fast = ' + fastText, cls: 'fast', node: nodeId(move.fast) }
    ];

    let tail;
    if (move.fast === null) {
      tail = 'fast 越过尾部变为 null';
    } else if (move.fast === n - 1) {
      tail = 'fast 已到最后一个节点，fast.next 为 null';
    } else {
      tail = 'fast 的后继仍然存在';
    }

    push({
      classes: classes,
      pointers: pointers,
      hud: isLast
        ? { label: '中点', value: 'slow = 第 ' + (move.slow + 1) + ' 个节点' }
        : { label: '快慢指针', value: '移动 ' + round + ' 次' },
      line: [4, 5, 6],
      explain: '第 ' + round + ' 轮：slow 走到第 ' + (move.slow + 1) + ' 个节点，' +
        (move.fast === null ? 'fast 越过尾部变为 null' : 'fast 走到第 ' + (move.fast + 1) + ' 个节点') +
        '；' + tail + (isLast ? '，循环结束。slow 指向后半段起点。' : '，继续循环。')
    });
  });

  push({
    classes: { [nodeId(mid)]: 'active' },
    pointers: [
      nullPtr('prev', 'prev = null', 'prev'),
      currPtr(mid)
    ],
    hud: { label: '阶段', value: '反转后半段' },
    line: [8, 9],
    explain: 'prev 置空，curr 指向后半段起点（第 ' + (mid + 1) + ' 个节点），准备原地反转后半段。'
  });

  let processed = 0;
  let prev = null;
  for (let i = mid; i < n; i++) {
    const next = i + 1 < n ? i + 1 : null;

    const saveClasses = processedClasses(processed);
    saveClasses[nodeId(i)] = 'active';
    if (next !== null) saveClasses[nodeId(next)] = 'ahead';

    push({
      classes: saveClasses,
      processed: processed,
      pointers: [prevPtr(prev), currPtr(i), nextPtr(next)],
      hud: { label: '反转进度', value: processed + ' / ' + rightSize },
      line: [11],
      explain: next === null
        ? '第 ' + (i + 1) + ' 个节点没有后继，记为 <code>next = null</code>。'
        : '先保存 next = 第 ' + (next + 1) + ' 个节点（值 ' + values[next] + '），防止反转指针后丢失后半段的剩余节点。'
    });

    processed += 1;
    const reverseClasses = processedClasses(processed, { [nodeId(i)]: 'done active' });
    push({
      classes: reverseClasses,
      processed: processed,
      pointers: [prevPtr(prev), currPtr(i), nextPtr(next)],
      hud: { label: '反转进度', value: processed + ' / ' + rightSize },
      line: [12],
      explain: prev === null
        ? '<code>curr.next = prev</code>：第 ' + (i + 1) + ' 个节点的 next 置为 null，后半段在这里断开。'
        : '<code>curr.next = prev</code>：第 ' + (i + 1) + ' 个节点指向第 ' + (prev + 1) + ' 个节点。'
    });

    prev = i;
    const curr = next;
    const advanceClasses = processedClasses(processed);
    if (curr !== null) {
      advanceClasses[nodeId(curr)] = 'active';
    } else {
      advanceClasses[nodeId(prev)] = 'done new-head';
    }

    push({
      classes: advanceClasses,
      processed: processed,
      pointers: [prevPtr(prev), currPtr(curr)],
      hud: { label: '反转进度', value: processed + ' / ' + rightSize },
      line: [13, 14],
      explain: curr === null
        ? 'prev 后移到第 ' + (prev + 1) + ' 个节点，curr 变为 null，反转结束；第 ' + (prev + 1) + ' 个节点成为后半段的新头。'
        : 'prev 后移到第 ' + (prev + 1) + ' 个节点，curr 后移到第 ' + (curr + 1) + ' 个节点。'
    });
  }

  push({
    classes: processedClasses(processed, {
      [nodeId(0)]: 'active',
      [nodeId(n - 1)]: n - 1 === 0 ? 'active' : 'ahead'
    }),
    processed: processed,
    pointers: [
      { key: 'left', text: 'left = ' + values[0], cls: 'left', node: nodeId(0) },
      { key: 'right', text: 'right = ' + values[n - 1], cls: 'right', node: nodeId(n - 1) }
    ],
    hud: { label: '阶段', value: '逐一比较' },
    line: [10, 16, 17],
    explain: '反转循环结束。left 指向前半段头节点，right 指向反转后后半段的头节点。'
  });

  for (let k = 1; k <= rightSize; k++) {
    const l = k - 1;
    const r = n - k;
    const equal = values[l] === values[r];

    if (!equal) {
      const classes = processedClasses(processed);
      for (let i = 0; i < l; i++) classes[nodeId(i)] = 'done';
      classes[nodeId(l)] = 'active';
      classes[nodeId(r)] = 'ahead';
      push({
        classes: classes,
        processed: processed,
        pointers: [
          { key: 'left', text: 'left = ' + values[l], cls: 'left', node: nodeId(l) },
          { key: 'right', text: 'right = ' + values[r], cls: 'right', node: nodeId(r) }
        ],
        hud: { label: '结果', value: 'false' },
        line: [19, 20],
        explain: '第 ' + k + ' 对：' + values[l] + ' != ' + values[r] + '，不是回文链表，返回 <code>false</code>。'
      });
      return states;
    }

    const nextLeft = k;
    const nextRight = r - 1 >= mid ? r - 1 : null;
    const classes = processedClasses(processed);
    for (let i = 0; i < k; i++) classes[nodeId(i)] = 'done';
    if (nextLeft < n) {
      classes[nodeId(nextLeft)] = 'active';
      if (nextRight !== null && nextRight !== nextLeft) classes[nodeId(nextRight)] = 'ahead';
    }

    const moveText = nextRight === null
      ? 'right 越过中点，右半段比较完毕。'
      : (nextLeft === nextRight
        ? '两个指针在中间节点汇合，接下来比较中间节点自身。'
        : 'left 右移、right 左移，继续比较下一对。');

    push({
      classes: classes,
      processed: processed,
      pointers: [
        nextLeft < n
          ? { key: 'left', text: 'left = ' + values[nextLeft], cls: 'left', node: nodeId(nextLeft) }
          : nullPtr('left', 'left = null', 'left'),
        nextRight === null
          ? nullPtr('right', 'right = null', 'right')
          : { key: 'right', text: 'right = ' + values[nextRight], cls: 'right', node: nodeId(nextRight) }
      ],
      hud: { label: '比较进度', value: k + ' / ' + rightSize },
      line: [18, 19, 22, 23],
      explain: '第 ' + k + ' 对：' + values[l] + ' == ' + values[r] +
        (l === r ? '（中间节点与自身比较）' : '') + '，相等；' + moveText
    });
  }

  const finalClasses = {};
  for (let i = 0; i < n; i++) finalClasses[nodeId(i)] = 'done';

  push({
    classes: finalClasses,
    processed: processed,
    pointers: [],
    hud: { label: '结果', value: 'true' },
    line: [25],
    explain: '所有对应位置都相等，链表是回文链表，返回 <code>true</code>。'
  });

  return states;
}

function buildArrayCopy(values) {
  const n = values.length;
  const xs = xsFor(n);
  const states = [];
  const pairs = Math.floor(n / 2);
  const valuesText = '[' + values.join(', ') + ']';

  function makeNodes(options) {
    const nodes = {};
    for (let i = 0; i < n; i++) {
      const id = nodeId(i);
      nodes[id] = {
        x: xs[i],
        y: Y_LIST,
        state: (options.list && options.list[id]) || 'idle'
      };
    }
    for (let i = 0; i < n; i++) {
      const id = cellId(i);
      nodes[id] = {
        x: xs[i],
        y: Y_ARRAY,
        state: (options.cells && options.cells[id]) || 'idle is-hidden'
      };
    }
    return nodes;
  }

  function listNullPtr(key, text, cls) {
    return { key: key, text: text, cls: cls, node: null, unboundX: NULL_X, yRef: nodeId(n - 1) };
  }

  function push(options) {
    const edges = [];
    for (let i = 0; i < n - 1; i++) {
      edges.push({ from: nodeId(i), to: nodeId(i + 1), kind: 'fwd' });
    }
    states.push({
      nodes: makeNodes(options),
      edges: edges,
      pointers: options.pointers,
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain
    });
  }

  push({
    pointers: [{ key: 'node', text: 'node = ' + values[0], cls: 'curr', node: nodeId(0) }],
    hud: { label: '复制进度', value: '0 / ' + n },
    line: [3, 4],
    explain: '新建动态数组 <code>vals</code>，node 指向链表头节点，准备逐个复制节点值。'
  });

  for (let i = 0; i < n; i++) {
    const list = {};
    for (let j = 0; j <= i; j++) list[nodeId(j)] = 'done';
    const cells = {};
    for (let j = 0; j < i; j++) cells[cellId(j)] = 'done';
    cells[cellId(i)] = 'active';
    const next = i + 1 < n ? i + 1 : null;

    push({
      list: list,
      cells: cells,
      pointers: [
        next === null
          ? listNullPtr('node', 'node = null', 'curr')
          : { key: 'node', text: 'node = ' + values[next], cls: 'curr', node: nodeId(next) }
      ],
      hud: { label: '复制进度', value: (i + 1) + ' / ' + n },
      line: [6, 7],
      explain: '把第 ' + (i + 1) + ' 个节点的值 ' + values[i] + ' 追加到 vals' +
        (next === null ? '；node 变为 null。' : '，node 后移到第 ' + (next + 1) + ' 个节点。')
    });
  }

  const allList = {};
  const allCells = {};
  for (let i = 0; i < n; i++) {
    allList[nodeId(i)] = 'done';
    allCells[cellId(i)] = 'done';
  }

  push({
    list: allList,
    cells: allCells,
    pointers: [listNullPtr('node', 'node = null', 'curr')],
    hud: { label: '数组 vals', value: valuesText },
    line: [5],
    explain: 'node == null，复制结束；vals = ' + valuesText + '。'
  });

  const initCells = {};
  for (let i = 0; i < n; i++) initCells[cellId(i)] = 'done';
  initCells[cellId(0)] = 'active';
  if (n > 1) initCells[cellId(n - 1)] = 'ahead';

  push({
    list: allList,
    cells: initCells,
    pointers: [
      { key: 'left', text: 'left = 0', cls: 'left', node: cellId(0) },
      { key: 'right', text: 'right = ' + (n - 1), cls: 'right', node: cellId(n - 1) }
    ],
    hud: { label: '比较进度', value: '0 / ' + pairs },
    line: [9],
    explain: 'left 指向数组首元素，right 指向数组末元素，开始向中间比较。'
  });

  for (let k = 1; k <= pairs; k++) {
    const l = k - 1;
    const r = n - k;
    const equal = values[l] === values[r];

    if (!equal) {
      const cells = {};
      for (let i = 0; i < n; i++) cells[cellId(i)] = 'done';
      cells[cellId(l)] = 'active';
      cells[cellId(r)] = 'ahead';
      push({
        list: allList,
        cells: cells,
        pointers: [
          { key: 'left', text: 'left = ' + l, cls: 'left', node: cellId(l) },
          { key: 'right', text: 'right = ' + r, cls: 'right', node: cellId(r) }
        ],
        hud: { label: '结果', value: 'false' },
        line: [11, 12],
        explain: 'vals[' + l + '] != vals[' + r + ']（' + values[l] + ' != ' + values[r] + '），不是回文链表，返回 <code>false</code>。'
      });
      return states;
    }

    const nextLeft = k;
    const nextRight = n - 1 - k;
    const cells = {};
    for (let i = 0; i < n; i++) cells[cellId(i)] = 'done';
    if (nextLeft < nextRight) {
      cells[cellId(nextLeft)] = 'active';
      cells[cellId(nextRight)] = 'ahead';
    } else if (nextLeft === nextRight) {
      cells[cellId(nextLeft)] = 'active';
    }

    const moveText = nextLeft < nextRight
      ? 'left++、right--，指针向中间收拢。'
      : (nextLeft === nextRight
        ? '两个指针在中间相遇。'
        : '指针交叉后 left > right，比较循环结束。');

    push({
      list: allList,
      cells: cells,
      pointers: [
        { key: 'left', text: 'left = ' + nextLeft, cls: 'left', node: cellId(nextLeft) },
        { key: 'right', text: 'right = ' + nextRight, cls: 'right', node: cellId(nextRight) }
      ],
      hud: { label: '比较进度', value: k + ' / ' + pairs },
      line: [11, 14, 15],
      explain: 'vals[' + l + '] == vals[' + r + ']（' + values[l] + ' == ' + values[r] + '）；' + moveText
    });
  }

  push({
    list: allList,
    cells: allCells,
    pointers: [],
    hud: { label: '结果', value: 'true' },
    line: [10, 17],
    explain: '所有对应位置都相等，链表是回文链表，返回 <code>true</code>。'
  });

  return states;
}

function makeReverseCase(item) {
  return {
    label: item.label,
    input: item.values.join(' → '),
    output: 'true',
    scene: {
      type: 'linked-list',
      nodes: item.values.map(function (value, index) {
        return { id: nodeId(index), value: value };
      }),
      rowLabels: []
    },
    states: buildReverseHalf(item.values)
  };
}

function makeArrayCase(item) {
  const nodes = [];
  item.values.forEach(function (value, index) {
    nodes.push({ id: nodeId(index), value: value });
  });
  item.values.forEach(function (value, index) {
    nodes.push({ id: cellId(index), value: value });
  });
  return {
    label: item.label,
    input: item.values.join(' → '),
    output: 'true',
    scene: {
      type: 'linked-list',
      nodes: nodes,
      rowLabels: [
        { text: '链表', top: Y_LIST, cls: 'origin-label' },
        { text: '数组 vals', top: Y_ARRAY, cls: 'new-label' }
      ]
    },
    states: buildArrayCopy(item.values)
  };
}

export default {
  id: 234,
  slug: 'palindrome-linked-list',
  title: '回文链表',
  englishTitle: 'Palindrome Linked List',
  difficulty: '简单',
  tags: ['链表', '双指针', '栈'],
  example: {
    input: '1 → 2 → 3 → 3 → 2 → 1',
    output: 'true'
  },
  solutions: [
    {
      id: 'reverse-half',
      num: '01',
      tabLabel: '反转后半',
      tabSmall: 'O(1) 空间',
      title: '快慢指针 + 反转后半',
      sub: 'slow 找中点 / 原地反转 / 双指针比对',
      file: '方法一 / reverse-half',
      time: 'O(n)',
      space: 'O(1)',
      idea: 'slow 定位后半段起点，原地反转后半段后与前半段逐一比对。',
      speed: 950,
      legend: [{ kind: 'fwd', label: '原始 next' }, { kind: 'rev', label: '已反转' }],
      code: CODE_REVERSE_HALF,
      cases: CASES.map(makeReverseCase)
    },
    {
      id: 'array-copy',
      num: '02',
      tabLabel: '数组双指针',
      tabSmall: 'O(n) 空间',
      title: '拷贝到数组再比对',
      sub: '先复制节点值 / 首尾双指针向中间',
      file: '方法二 / array',
      time: 'O(n)',
      space: 'O(n)',
      idea: '把节点值依次复制到数组，再用首尾指针向中间比较。',
      speed: 900,
      legend: [{ kind: 'fwd', label: '原始 next' }],
      code: CODE_ARRAY,
      cases: CASES.map(makeArrayCase)
    }
  ]
};
