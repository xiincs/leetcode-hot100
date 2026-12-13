const Y_NODE = 56;
const NULL_X = 94;

const CASES = [
  { label: '示例 1 · 删除中间节点', values: [1, 2, 3, 4, 5], n: 2 },
  { label: '示例 2 · 只有一个节点', values: [1], n: 1 },
  { label: '示例 3 · 删除尾节点', values: [1, 2], n: 1 }
];

function nodeId(index) {
  return 'n' + (index + 1);
}

function columnXs(count) {
  if (count <= 1) return [50];
  const step = Math.min(13, 72 / (count - 1));
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(50 + (i - (count - 1) / 2) * step);
  return xs;
}

function inputText(values, n) {
  return 'head = [' + values.join(',') + ']，n = ' + n;
}

function removeAt(values, target) {
  return values.filter(function (_, i) { return i !== target; });
}

function outputText(remaining) {
  return remaining.length ? remaining.join(' → ') : '[]';
}

function makeScene(values) {
  return {
    type: 'linked-list',
    nodes: [{ id: 'd', ghost: true, label: 'D' }].concat(
      values.map(function (value, i) {
        return { id: nodeId(i), value: value };
      })
    ),
    rowLabels: []
  };
}

function buildNodes(values, xs, classes, opts) {
  const nodes = {};
  const dummyVisible = !!(opts && opts.dummy);
  const dummyHot = !!(opts && opts.dummyHot);
  nodes.d = {
    x: xs[0],
    y: Y_NODE,
    state: dummyVisible ? (dummyHot ? 'ghost target' : 'ghost') : 'ghost is-hidden'
  };
  values.forEach(function (value, i) {
    nodes[nodeId(i)] = {
      x: xs[i + 1],
      y: Y_NODE,
      state: (classes && classes[i]) || 'idle'
    };
  });
  return nodes;
}

function buildEdges(values, opts) {
  const chain = [];
  if (opts && opts.dummy) chain.push('d');
  for (let i = 0; i < values.length; i++) {
    if (opts && opts.deleted && i === opts.targetIndex) continue;
    chain.push(nodeId(i));
  }

  const edges = [];
  for (let i = 0; i < chain.length - 1; i++) {
    const from = chain[i];
    const to = chain[i + 1];
    const fromIndex = from === 'd' ? -1 : Number(from.slice(1)) - 1;
    const toIndex = Number(to.slice(1)) - 1;
    edges.push({
      from: from,
      to: to,
      kind: toIndex === fromIndex + 1 ? 'fwd' : 'built'
    });
  }
  return edges;
}

function makePointer(key, text, cls, id) {
  if (id == null) {
    return { key: key, text: text, cls: cls, node: null, unboundX: NULL_X, yPct: Y_NODE };
  }
  return { key: key, text: text, cls: cls, node: id };
}

/* ───────────────── 方法一：哑节点 + 快慢指针 ───────────────── */

function buildTwoPointers(item) {
  const values = item.values;
  const n = item.n;
  const total = values.length;
  const target = total - n;
  const xs = columnXs(total + 1);
  const states = [];
  const firstSteps = n + 1;
  const syncSteps = total - n;

  function posId(pos) {
    if (pos === -1) return 'd';
    if (pos == null || pos >= total) return null;
    return nodeId(pos);
  }

  function posText(pos) {
    if (pos === -1) return 'dummy';
    if (pos == null || pos >= total) return 'null';
    return String(values[pos]);
  }

  function pushState(opts) {
    states.push({
      nodes: buildNodes(values, xs, opts.classes, { dummy: true, dummyHot: opts.dummyHot }),
      edges: buildEdges(values, { dummy: true }),
      pointers: [
        makePointer('fast', 'fast = ' + posText(opts.fastPos), 'fast', posId(opts.fastPos)),
        makePointer('slow', 'slow = ' + posText(opts.slowPos), 'slow', posId(opts.slowPos))
      ],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  pushState({
    fastPos: -1,
    slowPos: -1,
    classes: {},
    hud: { label: '目标', value: '倒数第 ' + n + ' 个' },
    line: [3, 4, 5],
    explain: '初始化：<code>dummy</code> 指向原头节点，<code>fast</code> 与 <code>slow</code> 都从 ' +
      '<code>dummy</code> 出发。让 fast 先走 n + 1 = ' + firstSteps + ' 步，拉开固定间隔。'
  });

  for (let i = 1; i <= firstSteps; i++) {
    const fastPos = i - 1;
    const classes = {};
    if (fastPos < total) classes[fastPos] = 'ahead';
    pushState({
      fastPos: fastPos,
      slowPos: -1,
      classes: classes,
      hud: { label: 'fast 先走', value: i + ' / ' + firstSteps },
      line: [7, 8],
      explain: '第 ' + i + ' 步：fast 后移到 ' + posText(fastPos) + '。' +
        '走满 n + 1 = ' + firstSteps + ' 步后，fast 与 slow 之间隔着 ' + firstSteps + ' 条边。'
    });
  }

  for (let j = 1; j <= syncSteps; j++) {
    const fastPos = n + j < total ? n + j : null;
    const slowPos = j - 1;
    const classes = { [slowPos]: 'active' };
    if (fastPos != null) classes[fastPos] = 'ahead';
    pushState({
      fastPos: fastPos,
      slowPos: slowPos,
      classes: classes,
      hud: { label: '同步前移', value: j + ' / ' + syncSteps },
      line: [10, 11, 12],
      explain: 'fast 与 slow 同时后移：fast 指向 ' + posText(fastPos) + '，slow 指向 ' +
        posText(slowPos) + '。两者间隔始终保持 n + 1 = ' + firstSteps + ' 条边。'
    });
  }

  const foundSlow = target - 1;
  const foundClasses = { [target]: 'ahead' };
  if (foundSlow >= 0) foundClasses[foundSlow] = 'active';
  pushState({
    fastPos: null,
    slowPos: foundSlow,
    classes: foundClasses,
    dummyHot: foundSlow === -1,
    hud: { label: '定位完成', value: 'slow 在目标前一个' },
    line: [10],
    explain: 'fast 走到 <code>null</code>，循环结束。slow 停在 ' +
      (foundSlow === -1 ? '<code>dummy</code>' : '节点 ' + values[foundSlow]) +
      '，它的下一个节点 ' + values[target] + ' 就是倒数第 ' + n + ' 个节点。'
  });

  const deletedClasses = {};
  values.forEach(function (_, i) {
    deletedClasses[i] = i === target ? 'is-hidden' : 'done';
  });
  states.push({
    nodes: buildNodes(values, xs, deletedClasses, { dummy: true }),
    edges: buildEdges(values, { dummy: true, deleted: true, targetIndex: target }),
    pointers: [
      makePointer('slow', 'slow = ' + posText(foundSlow), 'slow', posId(foundSlow))
    ],
    frames: [],
    hud: { label: '删除', value: '跳过节点 ' + values[target] },
    line: [14],
    explain: '执行 <code>slow.next = slow.next.next</code>，节点 ' + values[target] +
      ' 被跳过，链表长度减一。'
  });

  const remaining = removeAt(values, target);
  const headIndex = target === 0 ? (total > 1 ? 1 : null) : 0;
  const finalClasses = {};
  values.forEach(function (_, i) {
    finalClasses[i] = i === target ? 'is-hidden' : 'done';
  });
  if (headIndex != null) finalClasses[headIndex] = 'done new-head';

  states.push({
    nodes: buildNodes(values, xs, finalClasses, { dummy: true }),
    edges: buildEdges(values, { dummy: true, deleted: true, targetIndex: target }),
    pointers: [
      headIndex == null
        ? makePointer('head', 'head = null', 'head', null)
        : makePointer('head', 'head = ' + values[headIndex], 'head', nodeId(headIndex))
    ],
    frames: [],
    hud: { label: '完成', value: outputText(remaining) },
    line: [15],
    explain: '返回 <code>dummy.next</code>，删除后的链表为 ' + outputText(remaining) + '。'
  });

  return states;
}

/* ───────────────── 方法二：两次遍历 ───────────────── */

function buildTwoPass(item) {
  const values = item.values;
  const n = item.n;
  const total = values.length;
  const target = total - n;
  const xs = columnXs(total + 1);
  const states = [];
  const prevSteps = total - n;

  function pushState(opts) {
    states.push({
      nodes: buildNodes(values, xs, opts.classes, opts.dummyOpts),
      edges: buildEdges(values, opts.edgeOpts),
      pointers: opts.pointers,
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  const initClasses = {};
  initClasses[0] = 'active';
  pushState({
    classes: initClasses,
    dummyOpts: {},
    edgeOpts: {},
    pointers: [makePointer('node', 'node = ' + values[0], 'curr', nodeId(0))],
    hud: { label: '第一遍 · 求长度', value: 'length = 0' },
    line: [3, 4],
    explain: '第一遍遍历：<code>node</code> 从 <code>head</code> 出发，逐个统计节点个数。'
  });

  for (let i = 0; i < total; i++) {
    const classes = {};
    values.forEach(function (_, j) {
      classes[j] = j < i ? 'done' : (j === i ? 'active' : 'idle');
    });
    pushState({
      classes: classes,
      dummyOpts: {},
      edgeOpts: {},
      pointers: [makePointer('node', 'node = ' + values[i], 'curr', nodeId(i))],
      hud: { label: '第一遍 · 求长度', value: 'length = ' + (i + 1) },
      line: [4, 5],
      explain: 'node 指向节点 ' + values[i] + '，<code>length++</code> 后 length = ' + (i + 1) + '。'
    });
  }

  const doneClasses = {};
  values.forEach(function (_, i) { doneClasses[i] = 'done'; });
  pushState({
    classes: doneClasses,
    dummyOpts: {},
    edgeOpts: {},
    pointers: [makePointer('node', 'node = null', 'curr', null)],
    hud: { label: '第一遍 · 求长度', value: 'length = ' + total },
    line: [4],
    explain: 'node 走到 <code>null</code>，第一遍结束，length = ' + total +
      '。倒数第 ' + n + ' 个节点就是正数第 ' + (total - n + 1) + ' 个，需要先走到它的前一个。'
  });

  pushState({
    classes: doneClasses,
    dummyOpts: { dummy: true, dummyHot: true },
    edgeOpts: { dummy: true },
    pointers: [makePointer('prev', 'prev = dummy', 'prev', 'd')],
    hud: { label: '第二遍', value: 'prev = dummy' },
    line: [7, 8],
    explain: '建立 <code>dummy</code> 并让 <code>prev</code> 指向它；这样即使删除的是头节点，' +
      '也不需要特判。'
  });

  for (let j = 1; j <= prevSteps; j++) {
    const pos = j - 1;
    const classes = {};
    values.forEach(function (_, i) { classes[i] = i === pos ? 'done active' : 'done'; });
    const isLast = j === prevSteps;
    pushState({
      classes: classes,
      dummyOpts: { dummy: true },
      edgeOpts: { dummy: true },
      pointers: [makePointer('prev', 'prev = ' + values[pos], 'prev', nodeId(pos))],
      hud: { label: '移动 prev', value: j + ' / ' + prevSteps },
      line: [9, 10],
      explain: '第 ' + j + ' 次后移：prev 指向节点 ' + values[pos] + '。' +
        (isLast
          ? '后移 ' + prevSteps + ' 步后循环结束，prev 正好停在待删除节点的前一个。'
          : '循环条件 i < length - n = ' + prevSteps + ' 仍成立。')
    });
  }

  const foundPrev = target - 1;
  const foundClasses = { [target]: 'ahead' };
  if (foundPrev >= 0) foundClasses[foundPrev] = 'active';
  states.push({
    nodes: buildNodes(values, xs, foundClasses, { dummy: true, dummyHot: foundPrev === -1 }),
    edges: buildEdges(values, { dummy: true }),
    pointers: [
      makePointer(
        'prev',
        'prev = ' + (foundPrev === -1 ? 'dummy' : values[foundPrev]),
        'prev',
        foundPrev === -1 ? 'd' : nodeId(foundPrev)
      )
    ],
    frames: [],
    hud: { label: '定位完成', value: 'prev 在目标前一个' },
    line: [9],
    explain: 'i 走到 ' + prevSteps + '，循环结束。prev 的 <code>next</code> 就是正数第 ' +
      (total - n + 1) + ' 个节点 ' + values[target] + '，也就是倒数第 ' + n + ' 个。'
  });

  const deletedClasses = {};
  values.forEach(function (_, i) {
    deletedClasses[i] = i === target ? 'is-hidden' : 'done';
  });
  states.push({
    nodes: buildNodes(values, xs, deletedClasses, { dummy: true }),
    edges: buildEdges(values, { dummy: true, deleted: true, targetIndex: target }),
    pointers: [
      makePointer(
        'prev',
        'prev = ' + (foundPrev === -1 ? 'dummy' : values[foundPrev]),
        'prev',
        foundPrev === -1 ? 'd' : nodeId(foundPrev)
      )
    ],
    frames: [],
    hud: { label: '删除', value: '跳过节点 ' + values[target] },
    line: [12],
    explain: '执行 <code>prev.next = prev.next.next</code>，节点 ' + values[target] +
      ' 被跳过，链表长度减一。'
  });

  const remaining = removeAt(values, target);
  const headIndex = target === 0 ? (total > 1 ? 1 : null) : 0;
  const finalClasses = {};
  values.forEach(function (_, i) {
    finalClasses[i] = i === target ? 'is-hidden' : 'done';
  });
  if (headIndex != null) finalClasses[headIndex] = 'done new-head';

  states.push({
    nodes: buildNodes(values, xs, finalClasses, { dummy: true }),
    edges: buildEdges(values, { dummy: true, deleted: true, targetIndex: target }),
    pointers: [
      headIndex == null
        ? makePointer('head', 'head = null', 'head', null)
        : makePointer('head', 'head = ' + values[headIndex], 'head', nodeId(headIndex))
    ],
    frames: [],
    hud: { label: '完成', value: outputText(remaining) },
    line: [13],
    explain: '返回 <code>dummy.next</code>，删除后的链表为 ' + outputText(remaining) + '。'
  });

  return states;
}

/* ───────────────── Java 代码 ───────────────── */

const CODE_TWO_POINTERS = [
  'class Solution {',
  '    public ListNode removeNthFromEnd(ListNode head, int n) {',
  '        ListNode dummy = new ListNode(0, head);',
  '        ListNode fast = dummy;',
  '        ListNode slow = dummy;',
  '',
  '        for (int i = 0; i <= n; i++) {',
  '            fast = fast.next;',
  '        }',
  '        while (fast != null) {',
  '            fast = fast.next;',
  '            slow = slow.next;',
  '        }',
  '        slow.next = slow.next.next;',
  '        return dummy.next;',
  '    }',
  '}'
];

const CODE_TWO_PASS = [
  'class Solution {',
  '    public ListNode removeNthFromEnd(ListNode head, int n) {',
  '        int length = 0;',
  '        for (ListNode node = head; node != null; node = node.next) {',
  '            length++;',
  '        }',
  '        ListNode dummy = new ListNode(0, head);',
  '        ListNode prev = dummy;',
  '        for (int i = 0; i < length - n; i++) {',
  '            prev = prev.next;',
  '        }',
  '        prev.next = prev.next.next;',
  '        return dummy.next;',
  '    }',
  '}'
];

/* ───────────────── 用例与导出 ───────────────── */

function makeCase(item, builder) {
  const target = item.values.length - item.n;
  const remaining = removeAt(item.values, target);
  return {
    label: item.label,
    input: inputText(item.values, item.n),
    output: outputText(remaining),
    scene: makeScene(item.values),
    states: builder(item)
  };
}

export default {
  id: 19,
  slug: 'remove-nth-node-from-end-of-list',
  title: '删除链表的倒数第 N 个结点',
  englishTitle: 'Remove Nth Node From End of List',
  difficulty: '中等',
  tags: ['链表', '双指针'],
  example: {
    input: inputText(CASES[0].values, CASES[0].n),
    output: outputText(removeAt(CASES[0].values, CASES[0].values.length - CASES[0].n))
  },
  solutions: [
    {
      id: 'two-pointers',
      num: '01',
      tabLabel: '快慢指针',
      tabSmall: 'one pass',
      title: '哑节点 + 快慢指针',
      sub: '一次遍历 / 固定间隔同步前移',
      file: '方法一 / two pointers',
      time: 'O(L)',
      space: 'O(1)',
      idea: 'fast 先走 n+1 步，再与 slow 同步前进；fast 到尾时 slow 正好在待删除节点的前一个。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: 'next' },
        { kind: 'built', label: '删除后重连' }
      ],
      code: CODE_TWO_POINTERS,
      cases: CASES.map(function (item) { return makeCase(item, buildTwoPointers); })
    },
    {
      id: 'two-pass',
      num: '02',
      tabLabel: '两次遍历',
      tabSmall: 'length',
      title: '先求长度再删除',
      sub: '第一遍统计长度 / 第二遍走到前驱',
      file: '方法二 / length',
      time: 'O(L)',
      space: 'O(1)',
      idea: '先遍历得到长度 length，再从 dummy 走 length-n 步到待删除节点的前驱。',
      speed: 900,
      legend: [
        { kind: 'fwd', label: 'next' },
        { kind: 'built', label: '删除后重连' }
      ],
      code: CODE_TWO_PASS,
      cases: CASES.map(function (item) { return makeCase(item, buildTwoPass); })
    }
  ]
};
