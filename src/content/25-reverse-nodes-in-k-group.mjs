const Y_NODE = 56;
const NULL_X = 94;

const CASES = [
  { label: '示例 1 · k = 2', values: [1, 2, 3, 4, 5], k: 2 },
  { label: '示例 2 · k = 3', values: [1, 2, 3, 4, 5], k: 3 },
  { label: '边界 · k = 1', values: [1, 2], k: 1 }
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

function inputText(values, k) {
  return 'head = [' + values.join(',') + ']，k = ' + k;
}

function reversedGroups(values, k) {
  const out = values.slice();
  for (let s = 0; s + k <= out.length; s += k) {
    for (let i = 0, j = k - 1; i < j; i++, j--) {
      const tmp = out[s + i];
      out[s + i] = out[s + j];
      out[s + j] = tmp;
    }
  }
  return out;
}

function outputText(result) {
  return result.length ? result.join(' → ') : '[]';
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
  nodes.d = {
    x: xs[0],
    y: Y_NODE,
    state: showDummy ? 'ghost' : 'ghost is-hidden'
  };
  order.forEach(function (originalIndex, slot) {
    nodes[nodeId(originalIndex)] = {
      x: xs[slot + 1],
      y: Y_NODE,
      state: (classes && classes[originalIndex]) || 'idle'
    };
  });
  return nodes;
}

function buildOrderEdges(order, opts) {
  const edges = [];
  if (opts && opts.dummy && order.length) {
    edges.push({
      from: 'd',
      to: nodeId(order[0]),
      kind: order[0] === 0 ? 'fwd' : 'built'
    });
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

/* 组内部分反转阶段的边：前 t 个节点已掉头，其余保持原样 */
function buildPartialEdges(order, s, k, t) {
  const total = order.length;
  const edges = [];
  const groupNext = s + k < total ? s + k : null;

  if (s === 0) {
    edges.push({ from: 'd', to: nodeId(0), kind: 'fwd' });
  } else {
    edges.push({
      from: 'd',
      to: nodeId(order[0]),
      kind: order[0] === 0 ? 'fwd' : 'built'
    });
    for (let i = 0; i < s - 1; i++) {
      const from = order[i];
      const to = order[i + 1];
      edges.push({
        from: nodeId(from),
        to: nodeId(to),
        kind: to === from + 1 ? 'fwd' : 'built'
      });
    }
    const prev = order[s - 1];
    edges.push({
      from: nodeId(prev),
      to: nodeId(s),
      kind: s === prev + 1 ? 'fwd' : 'built'
    });
  }

  if (t === 0) {
    for (let i = 0; i < k - 1; i++) {
      edges.push({ from: nodeId(s + i), to: nodeId(s + i + 1), kind: 'fwd' });
    }
    if (groupNext != null) {
      edges.push({ from: nodeId(s + k - 1), to: nodeId(groupNext), kind: 'fwd' });
    }
  } else {
    for (let i = 0; i < t - 1; i++) {
      edges.push({ from: nodeId(s + i + 1), to: nodeId(s + i), kind: 'rev' });
    }
    if (groupNext != null) {
      edges.push({
        from: nodeId(s),
        to: nodeId(groupNext),
        kind: groupNext === s + 1 ? 'fwd' : 'built'
      });
    }
    for (let i = t; i < k - 1; i++) {
      edges.push({ from: nodeId(s + i), to: nodeId(s + i + 1), kind: 'fwd' });
    }
    if (t < k && groupNext != null) {
      edges.push({ from: nodeId(s + k - 1), to: nodeId(groupNext), kind: 'fwd' });
    }
  }

  if (groupNext != null) {
    for (let i = groupNext; i < total - 1; i++) {
      edges.push({ from: nodeId(i), to: nodeId(i + 1), kind: 'fwd' });
    }
  }

  return edges;
}

function makePointer(key, text, cls, id) {
  if (id == null) {
    return { key: key, text: text, cls: cls, node: null, unboundX: NULL_X, yPct: Y_NODE };
  }
  return { key: key, text: text, cls: cls, node: id };
}

/* ───────────────── 方法一：哑节点 + 分组迭代翻转 ───────────────── */

function buildIterative(item) {
  const values = item.values;
  const k = item.k;
  const total = values.length;
  const xs = columnXs(total + 1);
  const states = [];
  const order = values.map(function (_, i) { return i; });
  const groups = Math.floor(total / k);

  function pushState(opts) {
    states.push({
      nodes: buildNodes(values, xs, opts.classes, { order: order }),
      edges: opts.edges || buildOrderEdges(order, { dummy: true }),
      pointers: opts.pointers,
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  pushState({
    classes: {},
    pointers: [makePointer('groupPrev', 'groupPrev = dummy', 'head', 'd')],
    hud: { label: '初始化', value: 'k = ' + k },
    line: [3, 4],
    explain: '初始化：<code>dummy</code> 指向原头节点，<code>groupPrev</code> 指向 dummy，' +
      '表示上一组的尾节点。每组先确认有 k 个节点，再进行翻转。'
  });

  for (let g = 0; g < groups; g++) {
    const s = g * k;
    const groupPrevIndex = g === 0 ? -1 : order[s - 1];
    const groupPrevId = g === 0 ? 'd' : nodeId(groupPrevIndex);
    const groupPrevText = g === 0 ? 'dummy' : String(values[groupPrevIndex]);

    for (let i = 1; i <= k; i++) {
      const kthIndex = s + i - 1;
      const classes = {};
      for (let j = 0; j < s; j++) classes[j] = 'done';
      classes[kthIndex] = 'active';

      pushState({
        classes: classes,
        pointers: [
          makePointer('groupPrev', 'groupPrev = ' + groupPrevText, 'head', groupPrevId),
          makePointer('kth', 'kth = ' + values[kthIndex], 'curr', nodeId(kthIndex))
        ],
        hud: { label: '第 ' + (g + 1) + ' 组 · 数节点', value: i + ' / ' + k },
        line: i === 1 ? [7, 8, 9] : [8, 9],
        explain: '从 <code>groupPrev</code> 出发数第 ' + i + ' 个节点：kth 指向 ' +
          values[kthIndex] + (i < k ? '，继续数。' : '，凑满 k 个，可以翻转本组。')
      });
    }

    const groupNextId = s + k < total ? nodeId(s + k) : null;
    const groupNextText = s + k < total ? values[s + k] : 'null';

    const classesA = {};
    for (let j = 0; j < s; j++) classesA[j] = 'done';
    for (let j = s; j < s + k; j++) classesA[j] = 'ahead';

    pushState({
      classes: classesA,
      pointers: [
        makePointer('groupPrev', 'groupPrev = ' + groupPrevText, 'head', groupPrevId),
        makePointer('prev', 'prev = ' + (groupNextId ? groupNextText : 'null'), 'prev',
          groupNextId),
        makePointer('curr', 'curr = ' + values[s], 'curr', nodeId(s))
      ],
      hud: { label: '第 ' + (g + 1) + ' 组 · 准备翻转', value: '共 ' + k + ' 个节点' },
      line: [14, 15, 16],
      explain: '<code>groupNext = kth.next</code>，随后 <code>prev = groupNext</code>、' +
        '<code>curr = groupPrev.next</code>：组内指针即将逐个掉头，最终接到 groupNext 上。'
    });

    for (let t = 1; t <= k; t++) {
      const prevIndex = s + t - 1;
      const currIndex = t < k ? s + t : null;

      pushState({
        classes: classesA,
        edges: buildPartialEdges(order, s, k, t),
        pointers: [
          makePointer('groupPrev', 'groupPrev = ' + groupPrevText, 'head', groupPrevId),
          makePointer('prev', 'prev = ' + values[prevIndex], 'prev', nodeId(prevIndex)),
          makePointer(
            'curr',
            'curr = ' + (currIndex == null ? 'null' : values[currIndex]),
            'curr',
            currIndex == null ? null : nodeId(currIndex)
          )
        ],
        hud: { label: '第 ' + (g + 1) + ' 组 · 翻转', value: t + ' / ' + k },
        line: [17, 18, 19, 20, 21],
        explain: '组内第 ' + t + ' 步：<code>curr.next = prev</code> 让 ' + values[prevIndex] +
          ' 的 next 掉头，然后 <code>prev = curr</code>、<code>curr = next</code>。' +
          (t === k ? '组内全部反转完成，curr 已经走到 groupNext。' : '继续处理组内下一个节点。')
      });
    }

    for (let i = 0; i < k; i++) {
      order[s + i] = s + k - 1 - i;
    }

    const classesB = {};
    for (let j = 0; j < s + k; j++) classesB[j] = 'done';
    classesB[s] = 'done active';

    pushState({
      classes: classesB,
      pointers: [makePointer('groupPrev', 'groupPrev = ' + values[s], 'head', nodeId(s))],
      hud: { label: '第 ' + (g + 1) + ' 组完成', value: '已翻转 ' + (g + 1) + ' / ' + groups },
      line: [23, 24, 25],
      explain: '保存 <code>groupStart</code>（本组原头节点），执行 <code>groupPrev.next = kth</code> ' +
        '把上一组接到本组新的头节点 ' + values[s + k - 1] + '；' +
        '<code>groupPrev = groupStart</code>，它现在位于本组尾部 ' + values[s] + '。'
    });
  }

  const restStart = groups * k;
  const rest = total - restStart;
  const tailPrevId = groups === 0 ? 'd' : nodeId(order[restStart - 1]);
  const tailPrevText = groups === 0 ? 'dummy' : String(values[order[restStart - 1]]);

  if (rest > 0) {
    for (let i = 1; i <= rest; i++) {
      const kthIndex = restStart + i - 1;
      const classes = {};
      for (let j = 0; j < restStart; j++) classes[j] = 'done';
      classes[kthIndex] = 'active';

      pushState({
        classes: classes,
        pointers: [
          makePointer('groupPrev', 'groupPrev = ' + tailPrevText, 'head', tailPrevId),
          makePointer('kth', 'kth = ' + values[kthIndex], 'curr', nodeId(kthIndex))
        ],
        hud: { label: '剩余节点 · 数节点', value: i + ' / ' + k },
        line: i === 1 ? [7, 8, 9] : [8, 9],
        explain: '继续从 <code>groupPrev</code> 出发数节点，目前只数到 ' + i +
          ' 个（指向 ' + values[kthIndex] + '），还没凑满 k 个。'
      });
    }

    const classesNull = {};
    for (let j = 0; j < restStart; j++) classesNull[j] = 'done';
    pushState({
      classes: classesNull,
      pointers: [
        makePointer('groupPrev', 'groupPrev = ' + tailPrevText, 'head', tailPrevId),
        makePointer('kth', 'kth = null', 'curr', null)
      ],
      hud: { label: '剩余节点 · 数节点', value: 'kth = null' },
      line: [9],
      explain: 'kth 在数满 k 个之前就走到了 <code>null</code>，说明剩下的 ' + rest +
        ' 个节点不足一组。'
    });
  }

  const breakClasses = {};
  values.forEach(function (_, i) { breakClasses[i] = 'done'; });
  pushState({
    classes: breakClasses,
    pointers: [
      makePointer('groupPrev', 'groupPrev = ' + tailPrevText, 'head', tailPrevId)
    ],
    hud: {
      label: '结束循环',
      value: rest > 0 ? '剩余 ' + rest + ' 个保持原序' : '没有下一组'
    },
    line: [11, 12],
    explain: rest > 0
      ? '<code>kth == null</code>，if 判断成立，跳出外层循环；最后 ' + rest +
        ' 个节点保持原有顺序，直接留在链表尾部。'
      : 'kth 走不到 k 个节点就变成 <code>null</code>，没有下一组可翻转，跳出外层循环。'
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
    line: [27],
    explain: '返回 <code>dummy.next</code>，每 k 个一组翻转后的链表为 ' + outputText(result) + '。'
  });

  return states;
}

/* ───────────────── 方法二：递归 ───────────────── */

function buildRecursive(item) {
  const values = item.values;
  const k = item.k;
  const total = values.length;
  const xs = columnXs(total + 1);
  const states = [];
  const order = values.map(function (_, i) { return i; });

  const calls = [];
  let cursor = 0;
  for (;;) {
    if (cursor >= total) {
      calls.push({ level: calls.length, start: cursor, base: true, nullBase: true });
      break;
    }
    if (cursor + k > total) {
      calls.push({ level: calls.length, start: cursor, base: true, nullBase: false });
      break;
    }
    calls.push({ level: calls.length, start: cursor, base: false, nullBase: false });
    cursor += k;
  }
  const baseLevel = calls.length - 1;

  function frameSub(call) {
    if (call.nullBase) return 'null';
    if (call.base) return values.slice(call.start).join('…');
    return values.slice(call.start, call.start + k).join('…');
  }

  function makeFrames(shown, activeLevel, activeStatus, returnedFrom) {
    const frames = [];
    for (let i = 0; i < shown; i++) {
      let status = 'waiting';
      if (returnedFrom != null && i > returnedFrom) status = 'returned';
      if (activeLevel != null && i === activeLevel) status = activeStatus || 'active';
      frames.push({
        key: 'f' + (i + 1),
        name: 'f' + (i + 1),
        sub: frameSub(calls[i]),
        status: status
      });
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

  for (let level = 0; level < baseLevel; level++) {
    const call = calls[level];
    const s = call.start;

    const checkClasses = {};
    for (let j = 0; j < s; j++) checkClasses[j] = 'done';
    for (let j = s; j < s + k; j++) checkClasses[j] = 'ahead';

    pushState({
      classes: checkClasses,
      pointers: [
        makePointer('head', 'head = ' + values[s], 'head', nodeId(s))
      ],
      frames: makeFrames(level + 1, level),
      hud: { label: '第 ' + (level + 1) + ' 组 · 检查', value: 'k = ' + k },
      line: [4, 5, 8],
      explain: '<code>reverseKGroup(' + values[s] + ', ' + k + ')</code> 入栈：node 从 ' + values[s] +
        ' 出发走 k 步，确认这一组是否凑满 k 个节点。'
    });

    for (let i = 0; i < k; i++) {
      order[s + i] = s + k - 1 - i;
    }

    const reverseClasses = {};
    for (let j = 0; j < s; j++) reverseClasses[j] = 'done';
    for (let j = s; j < s + k; j++) reverseClasses[j] = 'done';
    reverseClasses[order[s]] = 'done active';

    pushState({
      classes: reverseClasses,
      pointers: [
        makePointer('head', 'head = ' + values[s], 'head', nodeId(s)),
        makePointer('prev', 'prev = ' + values[order[s]], 'prev', nodeId(order[s]))
      ],
      frames: makeFrames(level + 1, level),
      hud: { label: '第 ' + (level + 1) + ' 组 · 翻转', value: k + ' 个节点' },
      line: [10, 11, 12, 13, 14, 15, 16, 17, 18],
      explain: '组内指针逐个掉头：<code>curr.next = prev</code> 后 prev / curr 前移，' +
        'k 步后 prev 指向本组新的头节点 ' + values[order[s]] + '，原头节点成为组尾。'
    });

    const groupNextId = s + k < total ? nodeId(s + k) : null;

    pushState({
      classes: reverseClasses,
      pointers: [
        makePointer('node', 'groupNext = ' + (groupNextId ? values[s + k] : 'null'), 'curr',
          groupNextId)
      ],
      frames: makeFrames(level + 1, level),
      hud: { label: '第 ' + (level + 1) + ' 组 · 递归', value: '处理剩余链表' },
      line: [19],
      explain: '当前组已经翻转好，组尾的 <code>next</code> 也已指向 ' +
        (groupNextId ? '节点 ' + values[s + k] : '<code>null</code>') +
        '；接下来递归处理剩余链表，等结果返回后再接上。'
    });
  }

  const base = calls[baseLevel];
  const baseClasses = {};
  for (let j = 0; j < base.start; j++) baseClasses[j] = 'done';
  if (!base.nullBase) baseClasses[base.start] = 'active';

  pushState({
    classes: baseClasses,
    pointers: [
      base.nullBase
        ? makePointer('head', 'head = null', 'head', null)
        : makePointer('head', 'head = ' + values[base.start], 'head', nodeId(base.start))
    ],
    frames: makeFrames(calls.length, baseLevel, 'base'),
    hud: {
      label: '递归边界',
      value: base.nullBase ? 'head == null' : '不足 k 个节点'
    },
    line: base.nullBase ? [3, 4, 5, 6] : [5, 6],
    explain: base.nullBase
      ? '<code>head == null</code>：没有节点可以翻转，返回 <code>null</code>，开始回溯。'
      : '剩余节点不足 k 个，node 在循环中变成 <code>null</code>，直接返回 <code>head</code>，' +
        '这些节点保持原有顺序。'
  });

  for (let level = baseLevel - 1; level >= 0; level--) {
    const s = calls[level].start;
    const childIndex = s + k < total ? order[s + k] : null;

    const classes = {};
    order.forEach(function (originalIndex, slot) {
      classes[originalIndex] = slot >= s ? 'done' : 'idle';
    });
    classes[order[s]] = 'done active';

    pushState({
      classes: classes,
      pointers: [
        makePointer('ret', '返回 ' + values[order[s]], 'newhead', nodeId(order[s]))
      ],
      frames: makeFrames(calls.length, level, 'active', level),
      hud: { label: '回溯', value: 'f' + (level + 1) + ' 返回 ' + values[order[s]] },
      line: [19, 20],
      explain: '下一层返回 ' +
        (childIndex == null ? '<code>null</code>' : '节点 ' + values[childIndex]) +
        '，赋给组尾的 <code>next</code>；本层返回新的头节点 ' + values[order[s]] + '。'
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
    line: [20],
    explain: '所有递归调用返回，每 k 个一组翻转后的链表为 ' + outputText(result) + '。'
  });

  return states;
}

/* ───────────────── Java 代码 ───────────────── */

const CODE_ITERATIVE = [
  'class Solution {',
  '    public ListNode reverseKGroup(ListNode head, int k) {',
  '        ListNode dummy = new ListNode(0, head);',
  '        ListNode groupPrev = dummy;',
  '',
  '        while (true) {',
  '            ListNode kth = groupPrev;',
  '            for (int i = 0; i < k && kth != null; i++) {',
  '                kth = kth.next;',
  '            }',
  '            if (kth == null) {',
  '                break;',
  '            }',
  '            ListNode groupNext = kth.next;',
  '            ListNode prev = groupNext;',
  '            ListNode curr = groupPrev.next;',
  '            while (curr != groupNext) {',
  '                ListNode next = curr.next;',
  '                curr.next = prev;',
  '                prev = curr;',
  '                curr = next;',
  '            }',
  '            ListNode groupStart = groupPrev.next;',
  '            groupPrev.next = kth;',
  '            groupPrev = groupStart;',
  '        }',
  '        return dummy.next;',
  '    }',
  '}'
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    public ListNode reverseKGroup(ListNode head, int k) {',
  '        ListNode node = head;',
  '        for (int i = 0; i < k; i++) {',
  '            if (node == null) {',
  '                return head;',
  '            }',
  '            node = node.next;',
  '        }',
  '        ListNode groupNext = node;',
  '        ListNode prev = groupNext;',
  '        ListNode curr = head;',
  '        while (curr != groupNext) {',
  '            ListNode next = curr.next;',
  '            curr.next = prev;',
  '            prev = curr;',
  '            curr = next;',
  '        }',
  '        head.next = reverseKGroup(groupNext, k);',
  '        return prev;',
  '    }',
  '}'
];

/* ───────────────── 用例与导出 ───────────────── */

function makeCase(item, builder) {
  return {
    label: item.label,
    input: inputText(item.values, item.k),
    output: outputText(reversedGroups(item.values, item.k)),
    scene: makeScene(item.values),
    states: builder(item)
  };
}

export default {
  id: 25,
  slug: 'reverse-nodes-in-k-group',
  title: 'K 个一组翻转链表',
  englishTitle: 'Reverse Nodes in k-Group',
  difficulty: '困难',
  tags: ['链表', '递归'],
  example: {
    input: inputText(CASES[0].values, CASES[0].k),
    output: outputText(reversedGroups(CASES[0].values, CASES[0].k))
  },
  solutions: [
    {
      id: 'iterative-dummy',
      num: '01',
      tabLabel: '迭代分组',
      tabSmall: 'O(1) 空间',
      title: '哑节点 + 分组原地翻转',
      sub: '先找第 k 个节点 / 组内掉头后重连',
      file: '方法一 / dummy',
      time: 'O(n)',
      space: 'O(1)',
      idea: '用 dummy 和 groupPrev 标记每组前驱，确认凑满 k 个后在组内原地反转，再把组前后重新接好。',
      speed: 900,
      legend: [
        { kind: 'fwd', label: '原始 next' },
        { kind: 'built', label: '翻转 / 重连' }
      ],
      code: CODE_ITERATIVE,
      cases: CASES.map(function (item) { return makeCase(item, buildIterative); })
    },
    {
      id: 'recursive',
      num: '02',
      tabLabel: '递归法',
      tabSmall: 'recursion',
      title: '递归分组翻转',
      sub: '翻转当前组 / 递归处理剩余链表',
      file: '方法二 / recursion',
      time: 'O(n)',
      space: 'O(n/k)',
      idea: '确认当前组有 k 个节点后原地翻转，再递归处理下一组，并把当前组尾部接到递归结果。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '原始 next' },
        { kind: 'built', label: '翻转 / 重连' }
      ],
      code: CODE_RECURSIVE,
      cases: CASES.map(function (item) { return makeCase(item, buildRecursive); })
    }
  ]
};
