const Y_NODE = 56;
const NULL_X = 94;

const CASES = [
  { label: '示例 1 · 两对节点', values: [1, 2, 3, 4] },
  { label: '示例 2 · 空链表', values: [] },
  { label: '示例 3 · 单个节点', values: [1] }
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

function inputText(values) {
  return 'head = [' + values.join(',') + ']';
}

function swappedValues(values) {
  const out = values.slice();
  for (let i = 0; i + 1 < out.length; i += 2) {
    const tmp = out[i];
    out[i] = out[i + 1];
    out[i + 1] = tmp;
  }
  return out;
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
  const order = (opts && opts.order) ? opts.order : values.map(function (_, i) { return i; });
  const showDummy = !(opts && opts.hideDummy);
  const hotDummy = !!(opts && opts.hotDummy);
  nodes.d = {
    x: xs[0],
    y: Y_NODE,
    state: showDummy ? (hotDummy ? 'ghost target' : 'ghost') : 'ghost is-hidden'
  };
  order.forEach(function (originalIndex, slot) {
    const id = nodeId(originalIndex);
    nodes[id] = {
      x: xs[slot + 1],
      y: Y_NODE,
      state: (classes && classes[originalIndex]) || 'idle'
    };
  });
  return nodes;
}

function buildOrderEdges(order, opts) {
  const edges = [];
  if (opts && opts.dummy) {
    if (order.length) {
      edges.push({
        from: 'd',
        to: nodeId(order[0]),
        kind: order[0] === 0 ? 'fwd' : 'built'
      });
    }
  }
  for (let i = 0; i < order.length - 1; i++) {
    const from = order[i];
    const to = order[i + 1];
    edges.push({
      from: nodeId(from),
      to: nodeId(to),
      kind: to === from + 1 ? 'fwd' : 'built'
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

/* ───────────────── 方法一：哑节点 + 迭代交换 ───────────────── */

function buildIterative(item) {
  const values = item.values;
  const total = values.length;
  const xs = columnXs(total + 1);
  const states = [];
  const order = values.map(function (_, i) { return i; });
  const done = new Set();
  let pair = 0;

  function pushState(opts) {
    states.push({
      nodes: buildNodes(values, xs, opts.classes, { order: order }),
      edges: buildOrderEdges(order, { dummy: true }),
      pointers: opts.pointers,
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  pushState({
    classes: {},
    pointers: [makePointer('prev', 'prev = dummy', 'prev', 'd')],
    hud: { label: '开始', value: total + ' 个节点' },
    line: [3, 4],
    explain: '初始化：<code>dummy</code> 指向原头节点，<code>prev</code> 指向 dummy。' +
      '每一轮交换 <code>prev</code> 后面的两个节点。'
  });

  while (2 * pair + 1 < total) {
    const slot = 2 * pair;
    const firstIndex = order[slot];
    const secondIndex = order[slot + 1];
    const prevIndex = slot - 1;
    const prevId = pair === 0 ? 'd' : nodeId(order[prevIndex]);
    const prevText = pair === 0 ? 'dummy' : String(values[order[prevIndex]]);

    const classesA = {};
    done.forEach(function (idx) { classesA[idx] = 'done'; });
    classesA[firstIndex] = 'active';
    classesA[secondIndex] = 'ahead';

    pushState({
      classes: classesA,
      pointers: [
        makePointer('prev', 'prev = ' + prevText, 'prev', prevId),
        makePointer('first', 'first = ' + values[firstIndex], 'head', nodeId(firstIndex)),
        makePointer('second', 'second = ' + values[secondIndex], 'right', nodeId(secondIndex))
      ],
      hud: {
        label: '第 ' + (pair + 1) + ' 对',
        value: values[firstIndex] + ' ↔ ' + values[secondIndex]
      },
      line: [6, 7, 8],
      explain: '第 ' + (pair + 1) + ' 轮：<code>first = prev.next = ' + values[firstIndex] +
        '</code>，<code>second = first.next = ' + values[secondIndex] +
        '</code>，准备交换这两个相邻节点。'
    });

    const tmp = order[slot];
    order[slot] = order[slot + 1];
    order[slot + 1] = tmp;
    done.add(firstIndex);
    done.add(secondIndex);

    const classesB = {};
    done.forEach(function (idx) { classesB[idx] = 'done'; });
    classesB[firstIndex] = 'done active';

    pushState({
      classes: classesB,
      pointers: [
        makePointer('prev', 'prev = ' + values[firstIndex], 'prev', nodeId(firstIndex))
      ],
      hud: {
        label: '交换完成',
        value: values[secondIndex] + ' → ' + values[firstIndex]
      },
      line: [9, 10, 11, 12],
      explain: '重连三个指针：<code>prev.next = second</code>，<code>first.next = second.next</code>，' +
        '<code>second.next = first</code>；最后 <code>prev = first</code>，准备处理下一对。'
    });

    pair += 1;
  }

  const endClasses = {};
  values.forEach(function (_, i) { endClasses[i] = 'done'; });

  let endValue;
  let endExplain;
  if (total === 0) {
    endValue = '空链表';
    endExplain = '<code>prev.next == null</code>，<code>while</code> 条件不成立，直接结束循环。';
  } else if (total === 1) {
    endValue = '只有 1 个节点';
    endExplain = '<code>prev.next.next == null</code>，只剩下一个节点无法配对，循环结束。';
  } else if (total % 2 === 1) {
    endValue = '剩余 ' + values[order[total - 1]];
    endExplain = '最后只剩节点 ' + values[order[total - 1]] +
      '，<code>prev.next.next == null</code>，无法配对，循环结束。';
  } else {
    endValue = '全部成对';
    endExplain = '所有节点都已完成两两交换，<code>prev.next == null</code>，循环结束。';
  }

  const endPrevId = pair === 0 ? 'd' : nodeId(order[2 * pair - 1]);
  const endPrevText = pair === 0 ? 'dummy' : String(values[order[2 * pair - 1]]);

  pushState({
    classes: endClasses,
    pointers: [makePointer('prev', 'prev = ' + endPrevText, 'prev', endPrevId)],
    hud: { label: '循环结束', value: endValue },
    line: [6],
    explain: endExplain
  });

  const finalClasses = {};
  values.forEach(function (_, i) { finalClasses[i] = 'done'; });
  if (total > 0) finalClasses[order[0]] = 'done new-head';

  const result = order.map(function (idx) { return values[idx]; });

  states.push({
    nodes: buildNodes(values, xs, finalClasses, { order: order }),
    edges: buildOrderEdges(order, { dummy: true }),
    pointers: [
      total === 0
        ? makePointer('head', 'head = null', 'head', null)
        : makePointer('head', 'head = ' + values[order[0]], 'head', nodeId(order[0]))
    ],
    frames: [],
    hud: { label: '完成', value: outputText(result) },
    line: [14],
    explain: '返回 <code>dummy.next</code>，交换后的链表为 ' + outputText(result) + '。'
  });

  return states;
}

/* ───────────────── 方法二：递归 ───────────────── */

function buildRecursive(item) {
  const values = item.values;
  const total = values.length;
  const xs = columnXs(total + 1);
  const states = [];
  const order = values.map(function (_, i) { return i; });

  const calls = [];
  let level = 0;
  for (;;) {
    const headIndex = level * 2;
    if (headIndex >= total) {
      calls.push({ level: level, headIndex: null, secondIndex: null, base: true, sub: 'null' });
      break;
    }
    if (headIndex + 1 >= total) {
      calls.push({
        level: level,
        headIndex: headIndex,
        secondIndex: null,
        base: true,
        sub: String(values[headIndex])
      });
      break;
    }
    calls.push({
      level: level,
      headIndex: headIndex,
      secondIndex: headIndex + 1,
      base: false,
      sub: values[headIndex] + ' ↔ ' + values[headIndex + 1]
    });
    level += 1;
  }
  const baseLevel = calls.length - 1;

  function makeFrames(shown, activeLevel, activeStatus, returnedFrom) {
    const frames = [];
    for (let k = 0; k < shown; k++) {
      let status = 'waiting';
      if (returnedFrom != null && k > returnedFrom) status = 'returned';
      if (activeLevel != null && k === activeLevel) status = activeStatus || 'active';
      frames.push({ key: 'f' + (k + 1), name: 'f' + (k + 1), sub: calls[k].sub, status: status });
    }
    return frames;
  }

  function pushState(opts) {
    states.push({
      nodes: buildNodes(values, xs, opts.classes, { order: order, hideDummy: true }),
      edges: buildOrderEdges(order, {}),
      pointers: opts.pointers,
      frames: opts.frames,
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  for (let k = 0; k < baseLevel; k++) {
    const call = calls[k];
    const classes = {};
    classes[call.headIndex] = 'active';
    classes[call.secondIndex] = 'ahead';
    pushState({
      classes: classes,
      pointers: [
        makePointer('head', 'head = ' + values[call.headIndex], 'head', nodeId(call.headIndex)),
        makePointer(
          'second',
          'second = ' + values[call.secondIndex],
          'right',
          nodeId(call.secondIndex)
        )
      ],
      frames: makeFrames(k + 1, k),
      hud: { label: '递归深度', value: (k + 1) + ' / ' + calls.length },
      line: [3, 6, 7],
      explain: '<code>swapPairs(' + values[call.headIndex] + ')</code> 入栈：<code>second = ' +
        values[call.secondIndex] + '</code>，继续递归交换 <code>second.next</code> 之后的链表。'
    });
  }

  const baseCall = calls[baseLevel];
  const baseClasses = {};
  if (baseCall.headIndex != null) baseClasses[baseCall.headIndex] = 'active';
  pushState({
    classes: baseClasses,
    pointers: [
      baseCall.headIndex == null
        ? makePointer('head', 'head = null', 'head', null)
        : makePointer('head', 'head = ' + values[baseCall.headIndex], 'head', nodeId(baseCall.headIndex))
    ],
    frames: makeFrames(calls.length, baseLevel, 'base'),
    hud: {
      label: '递归边界',
      value: baseCall.headIndex == null ? 'head == null' : 'head.next == null'
    },
    line: [3, 4],
    explain: baseCall.headIndex == null
      ? '<code>head == null</code>：没有节点可以交换，返回 <code>null</code>，开始回溯。'
      : '<code>head.next == null</code>：只剩一个节点 ' + values[baseCall.headIndex] +
        '，无法配对，直接返回 <code>head</code>，开始回溯。'
  });

  for (let k = baseLevel - 1; k >= 0; k--) {
    const call = calls[k];
    const slot = 2 * k;
    const tmp = order[slot];
    order[slot] = order[slot + 1];
    order[slot + 1] = tmp;

    const childIndex = slot + 2 < order.length ? order[slot + 2] : null;
    const classes = {};
    order.slice(slot).forEach(function (idx) { classes[idx] = 'done'; });
    classes[order[slot]] = 'done active';

    pushState({
      classes: classes,
      pointers: [
        makePointer('ret', '返回 ' + values[call.secondIndex], 'newhead', nodeId(order[slot]))
      ],
      frames: makeFrames(calls.length, k, 'active', k),
      hud: { label: '回溯', value: 'f' + (k + 1) + ' 返回 ' + values[call.secondIndex] },
      line: [7, 8, 9],
      explain: '下一层返回 ' +
        (childIndex == null ? '<code>null</code>' : '节点 ' + values[childIndex]) +
        '，赋给 <code>head.next</code>；再令 <code>second.next = head</code>，局部链表变成 ' +
        values[call.secondIndex] + ' → ' + values[call.headIndex] +
        (childIndex == null ? '。' : ' → …。')
    });
  }

  const finalClasses = {};
  values.forEach(function (_, i) { finalClasses[i] = 'done'; });
  if (total > 0) finalClasses[order[0]] = 'done new-head';

  const result = order.map(function (idx) { return values[idx]; });

  states.push({
    nodes: buildNodes(values, xs, finalClasses, { order: order, hideDummy: true }),
    edges: buildOrderEdges(order, {}),
    pointers: [
      total === 0
        ? makePointer('head', 'head = null', 'head', null)
        : makePointer('head', 'head = ' + values[order[0]], 'head', nodeId(order[0]))
    ],
    frames: makeFrames(calls.length, null, null, -1),
    hud: { label: '完成', value: outputText(result) },
    line: [4],
    explain: '所有递归调用返回，交换后的链表为 ' + outputText(result) + '。'
  });

  return states;
}

/* ───────────────── Java 代码 ───────────────── */

const CODE_ITERATIVE = [
  'class Solution {',
  '    public ListNode swapPairs(ListNode head) {',
  '        ListNode dummy = new ListNode(0, head);',
  '        ListNode prev = dummy;',
  '',
  '        while (prev.next != null && prev.next.next != null) {',
  '            ListNode first = prev.next;',
  '            ListNode second = first.next;',
  '            prev.next = second;',
  '            first.next = second.next;',
  '            second.next = first;',
  '            prev = first;',
  '        }',
  '        return dummy.next;',
  '    }',
  '}'
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    public ListNode swapPairs(ListNode head) {',
  '        if (head == null || head.next == null) {',
  '            return head;',
  '        }',
  '        ListNode second = head.next;',
  '        head.next = swapPairs(second.next);',
  '        second.next = head;',
  '        return second;',
  '    }',
  '}'
];

/* ───────────────── 用例与导出 ───────────────── */

function makeCase(item, builder) {
  return {
    label: item.label,
    input: inputText(item.values),
    output: outputText(swappedValues(item.values)),
    scene: makeScene(item.values),
    states: builder(item)
  };
}

export default {
  id: 24,
  slug: 'swap-nodes-in-pairs',
  title: '两两交换链表中的节点',
  englishTitle: 'Swap Nodes in Pairs',
  difficulty: '中等',
  tags: ['链表', '递归'],
  example: {
    input: inputText(CASES[0].values),
    output: outputText(swappedValues(CASES[0].values))
  },
  solutions: [
    {
      id: 'iterative-dummy',
      num: '01',
      tabLabel: '迭代交换',
      tabSmall: 'dummy',
      title: '哑节点 + 原地交换',
      sub: '每次重连三个指针 / prev 后移',
      file: '方法一 / dummy',
      time: 'O(n)',
      space: 'O(1)',
      idea: '用 dummy 固定头节点，每轮重连 prev、first、second 的 next 指针，再把 prev 移到 first。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '原始 next' },
        { kind: 'built', label: '重连后的 next' }
      ],
      code: CODE_ITERATIVE,
      cases: CASES.map(function (item) { return makeCase(item, buildIterative); })
    },
    {
      id: 'recursive',
      num: '02',
      tabLabel: '递归法',
      tabSmall: 'recursion',
      title: '递归交换',
      sub: '先交换后续部分 / 回溯时拼接当前对',
      file: '方法二 / recursion',
      time: 'O(n)',
      space: 'O(n)',
      idea: '递归交换 second.next 之后的链表，回溯时把 second 和 head 接成 second → head。',
      speed: 1000,
      legend: [
        { kind: 'fwd', label: '原始 next' },
        { kind: 'built', label: '重连后的 next' }
      ],
      code: CODE_RECURSIVE,
      cases: CASES.map(function (item) { return makeCase(item, buildRecursive); })
    }
  ]
};
