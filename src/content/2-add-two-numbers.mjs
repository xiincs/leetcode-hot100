const Y_L1 = 24;
const Y_L2 = 46;
const Y_CARRY = 65;
const Y_RESULT = 76;
const NULL_X = 94;

const CASES = [
  { label: '示例 1 · 中间进位', a: [2, 4, 3], b: [5, 6, 4] },
  { label: '示例 2 · 全零', a: [0], b: [0] },
  { label: '示例 3 · 最终进位', a: [9, 9, 9, 9, 9, 9, 9], b: [9, 9, 9, 9] }
];

function aId(index) {
  return 'a' + (index + 1);
}

function bId(index) {
  return 'b' + (index + 1);
}

function rId(index) {
  return 'r' + (index + 1);
}

function columnXs(count) {
  if (count <= 1) return [50];
  const step = Math.min(13, 72 / (count - 1));
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(50 + (i - (count - 1) / 2) * step);
  return xs;
}

function planRounds(a, b) {
  const rounds = [];
  let carry = 0;
  let i = 0;
  while (i < a.length || i < b.length || carry !== 0) {
    const av = i < a.length ? a[i] : null;
    const bv = i < b.length ? b[i] : null;
    const sum = carry + (av == null ? 0 : av) + (bv == null ? 0 : bv);
    rounds.push({
      index: i,
      av: av,
      bv: bv,
      carry: carry,
      sum: sum,
      digit: sum % 10,
      nextCarry: Math.floor(sum / 10)
    });
    carry = Math.floor(sum / 10);
    i += 1;
  }
  return rounds;
}

function inputText(a, b) {
  return 'l1 = [' + a.join(',') + ']，l2 = [' + b.join(',') + ']';
}

function outputText(digits) {
  return digits.join(' → ');
}

function makeScene(a, b, digits) {
  const nodes = [];
  a.forEach(function (value, i) {
    nodes.push({ id: aId(i), value: value });
  });
  b.forEach(function (value, i) {
    nodes.push({ id: bId(i), value: value });
  });
  digits.forEach(function (value, i) {
    nodes.push({ id: rId(i), value: value });
  });
  return {
    type: 'linked-list',
    nodes: nodes,
    rowLabels: [
      { text: 'l1', top: Y_L1, cls: 'origin-label' },
      { text: 'l2', top: Y_L2, cls: 'origin-label' },
      { text: '结果', top: Y_RESULT, cls: 'new-label' }
    ]
  };
}

function makeSourceEdges(a, b) {
  const edges = [];
  for (let i = 0; i < a.length - 1; i++) {
    edges.push({ from: aId(i), to: aId(i + 1), kind: 'fwd' });
  }
  for (let i = 0; i < b.length - 1; i++) {
    edges.push({ from: bId(i), to: bId(i + 1), kind: 'fwd' });
  }
  return edges;
}

function makeResultEdges(count) {
  const edges = [];
  for (let i = 0; i < count - 1; i++) {
    edges.push({ from: rId(i), to: rId(i + 1), kind: 'built' });
  }
  return edges;
}

/* ───────────────── 方法一：哑节点 + 进位模拟 ───────────────── */

function buildIterative(a, b) {
  const rounds = planRounds(a, b);
  const digits = rounds.map(function (round) { return round.digit; });
  const count = Math.max(a.length, b.length, digits.length);
  const xs = columnXs(count);
  const states = [];

  function makeNodes(opts) {
    const nodes = {};
    a.forEach(function (value, i) {
      let cls = 'idle';
      if (i < opts.consumedA) cls = 'done';
      else if (i === opts.activeA) cls = 'active';
      nodes[aId(i)] = { x: xs[i], y: Y_L1, state: cls };
    });
    b.forEach(function (value, i) {
      let cls = 'idle';
      if (i < opts.consumedB) cls = 'done';
      else if (i === opts.activeB) cls = 'active';
      nodes[bId(i)] = { x: xs[i], y: Y_L2, state: cls };
    });
    digits.forEach(function (value, i) {
      let cls = 'is-hidden';
      if (i < opts.created) {
        cls = 'done';
        if (i === opts.activeResult) cls = 'done active';
        if (opts.final && i === 0) cls = 'done new-head';
      }
      nodes[rId(i)] = { x: xs[i], y: Y_RESULT, state: cls };
    });
    return nodes;
  }

  function makePointers(opts) {
    if (opts.final) {
      return [{ key: 'head', text: 'head = ' + digits[0], cls: 'newhead', node: rId(0) }];
    }

    const out = [];
    if (opts.pointerA == null) {
      out.push({ key: 'l1', text: 'l1 = null', cls: 'head', node: null, unboundX: NULL_X, yPct: Y_L1 });
    } else {
      out.push({ key: 'l1', text: 'l1 = ' + a[opts.pointerA], cls: 'head', node: aId(opts.pointerA) });
    }
    if (opts.pointerB == null) {
      out.push({ key: 'l2', text: 'l2 = null', cls: 'right', node: null, unboundX: NULL_X, yPct: Y_L2 });
    } else {
      out.push({ key: 'l2', text: 'l2 = ' + b[opts.pointerB], cls: 'right', node: bId(opts.pointerB) });
    }
    if (opts.tail == null) {
      out.push({ key: 'tail', text: 'tail = dummy', cls: 'curr', node: null, unboundX: xs[0], yPct: Y_RESULT });
    } else {
      out.push({ key: 'tail', text: 'tail = ' + digits[opts.tail], cls: 'curr', node: rId(opts.tail) });
    }
    out.push({
      key: 'carry',
      text: 'carry = ' + opts.carry,
      cls: 'prev',
      node: null,
      unboundX: xs[Math.min(opts.carryX, count - 1)],
      yPct: Y_CARRY
    });
    return out;
  }

  function pushState(opts) {
    states.push({
      nodes: makeNodes(opts),
      edges: makeSourceEdges(a, b).concat(makeResultEdges(opts.created)),
      pointers: makePointers(opts),
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  pushState({
    consumedA: 0,
    consumedB: 0,
    activeA: null,
    activeB: null,
    created: 0,
    activeResult: null,
    pointerA: 0,
    pointerB: 0,
    tail: null,
    carry: 0,
    carryX: 0,
    hud: { label: '初始化', value: 'carry = 0' },
    line: [3, 4, 5],
    explain: '初始化：<code>dummy</code> 是结果链表的哨兵节点，<code>tail = dummy</code>；' +
      '<code>carry = 0</code>，l1、l2 指向两条链表的头节点。'
  });

  rounds.forEach(function (round, i) {
    const aText = round.av == null ? '0' : String(round.av);
    const bText = round.bv == null ? '0' : String(round.bv);
    const extra = round.av == null && round.bv == null;

    pushState({
      consumedA: Math.min(i, a.length),
      consumedB: Math.min(i, b.length),
      activeA: round.av == null ? null : i,
      activeB: round.bv == null ? null : i,
      created: i,
      activeResult: null,
      pointerA: round.av == null ? null : i,
      pointerB: round.bv == null ? null : i,
      tail: i === 0 ? null : i - 1,
      carry: round.carry,
      carryX: i,
      hud: {
        label: extra ? '补最后一位' : '第 ' + (i + 1) + ' 位',
        value: aText + ' + ' + bText + ' + ' + round.carry + ' = ' + round.sum
      },
      line: [8]
        .concat(round.av == null ? [] : [9, 10])
        .concat(round.bv == null ? [] : [13, 14]),
      explain: extra
        ? '两条链表都已走完，但 <code>carry = 1</code>，循环继续补一位：0 + 0 + 1 = 1。'
        : '处理第 ' + (i + 1) + ' 位：l1 ' + (round.av == null ? '已为空，按 0 计' : '取 ' + round.av) +
          '，l2 ' + (round.bv == null ? '已为空，按 0 计' : '取 ' + round.bv) +
          '；<code>sum = ' + aText + ' + ' + bText + ' + ' + round.carry + ' = ' + round.sum + '</code>。'
    });

    pushState({
      consumedA: Math.min(i + 1, a.length),
      consumedB: Math.min(i + 1, b.length),
      activeA: null,
      activeB: null,
      created: i + 1,
      activeResult: i,
      pointerA: i + 1 < a.length ? i + 1 : null,
      pointerB: i + 1 < b.length ? i + 1 : null,
      tail: i,
      carry: round.nextCarry,
      carryX: i + 1,
      hud: {
        label: '写入第 ' + (i + 1) + ' 位',
        value: round.digit + '，进位 ' + round.nextCarry
      },
      line: (round.av == null ? [] : [11])
        .concat(round.bv == null ? [] : [15])
        .concat([17, 18, 19]),
      explain: '把个位 <code>' + round.digit + '</code> 写入新节点并接到 tail 后面，tail 后移；' +
        '<code>carry = ' + round.sum + ' / 10 = ' + round.nextCarry + '</code>' +
        (round.nextCarry ? '，留给下一位。' : '，本轮没有进位。')
    });
  });

  pushState({
    consumedA: a.length,
    consumedB: b.length,
    activeA: null,
    activeB: null,
    created: digits.length,
    activeResult: null,
    final: true,
    pointerA: null,
    pointerB: null,
    tail: digits.length - 1,
    carry: 0,
    carryX: 0,
    hud: { label: '完成', value: outputText(digits) },
    line: [21],
    explain: '两条链表都处理完且 <code>carry = 0</code>，循环结束；返回 <code>dummy.next</code>，' +
      '结果链表为 ' + outputText(digits) + '。'
  });

  return states;
}

/* ───────────────── 方法二：递归 ───────────────── */

function buildRecursive(a, b) {
  const rounds = planRounds(a, b);
  const digits = rounds.map(function (round) { return round.digit; });
  const count = Math.max(a.length, b.length, digits.length);
  const xs = columnXs(count);
  const states = [];
  const totalCalls = rounds.length + 1;

  function frameSub(k) {
    if (k >= rounds.length) return 'null + null + 0';
    const round = rounds[k];
    return (round.av == null ? 'null' : round.av) + ' + ' +
      (round.bv == null ? 'null' : round.bv) + ' + ' + round.carry;
  }

  function makeFrames(shown, activeIndex, activeStatus, returnedFrom) {
    const frames = [];
    for (let k = 0; k < shown; k++) {
      let status = 'waiting';
      if (returnedFrom != null && k > returnedFrom) status = 'returned';
      if (activeIndex != null && k === activeIndex) status = activeStatus || 'active';
      frames.push({ key: 'f' + (k + 1), name: 'f' + (k + 1), sub: frameSub(k), status: status });
    }
    return frames;
  }

  function makeNodes(opts) {
    const nodes = {};
    const consumedA = opts.allDone ? a.length : (opts.activeA == null ? a.length : opts.activeA);
    const consumedB = opts.allDone ? b.length : (opts.activeB == null ? b.length : opts.activeB);
    a.forEach(function (value, i) {
      let cls = 'idle';
      if (i < consumedA) cls = 'done';
      else if (i === opts.activeA) cls = 'active';
      nodes[aId(i)] = { x: xs[i], y: Y_L1, state: cls };
    });
    b.forEach(function (value, i) {
      let cls = 'idle';
      if (i < consumedB) cls = 'done';
      else if (i === opts.activeB) cls = 'active';
      nodes[bId(i)] = { x: xs[i], y: Y_L2, state: cls };
    });
    digits.forEach(function (value, i) {
      let cls = 'is-hidden';
      if (i < opts.created) {
        cls = 'done';
        if (i === opts.activeResult) cls = 'done active';
        if (opts.final && i === 0) cls = 'done new-head';
      }
      nodes[rId(i)] = { x: xs[i], y: Y_RESULT, state: cls };
    });
    return nodes;
  }

  function makeEdges(linkedFrom) {
    const edges = makeSourceEdges(a, b);
    if (linkedFrom != null) {
      for (let i = linkedFrom; i < digits.length - 1; i++) {
        edges.push({ from: rId(i), to: rId(i + 1), kind: 'built' });
      }
    }
    return edges;
  }

  function sourcePointers(pointerA, pointerB, carryValue, carryX) {
    const out = [];
    if (pointerA == null) {
      out.push({ key: 'l1', text: 'l1 = null', cls: 'head', node: null, unboundX: NULL_X, yPct: Y_L1 });
    } else {
      out.push({ key: 'l1', text: 'l1 = ' + a[pointerA], cls: 'head', node: aId(pointerA) });
    }
    if (pointerB == null) {
      out.push({ key: 'l2', text: 'l2 = null', cls: 'right', node: null, unboundX: NULL_X, yPct: Y_L2 });
    } else {
      out.push({ key: 'l2', text: 'l2 = ' + b[pointerB], cls: 'right', node: bId(pointerB) });
    }
    if (carryValue != null) {
      out.push({
        key: 'carry',
        text: 'carry = ' + carryValue,
        cls: 'prev',
        node: null,
        unboundX: xs[Math.min(carryX, count - 1)],
        yPct: Y_CARRY
      });
    }
    return out;
  }

  function pushState(opts) {
    states.push({
      nodes: makeNodes(opts),
      edges: makeEdges(opts.linkedFrom),
      pointers: opts.pointers,
      frames: opts.frames,
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  pushState({
    activeA: 0,
    activeB: 0,
    created: 0,
    activeResult: null,
    linkedFrom: null,
    pointers: sourcePointers(0, 0, 0, 0),
    frames: makeFrames(1, 0),
    hud: { label: '递归入口', value: 'add(l1, l2, 0)' },
    line: [3],
    explain: '链表按逆序存储，头节点就是最低位。入口调用 <code>add(l1, l2, 0)</code>，进位初始为 0。'
  });

  rounds.forEach(function (round, i) {
    const aText = round.av == null ? '0' : String(round.av);
    const bText = round.bv == null ? '0' : String(round.bv);
    const extra = round.av == null && round.bv == null;

    pushState({
      activeA: round.av == null ? null : i,
      activeB: round.bv == null ? null : i,
      created: i,
      activeResult: null,
      linkedFrom: null,
      pointers: sourcePointers(
        round.av == null ? null : i,
        round.bv == null ? null : i,
        round.carry,
        i
      ),
      frames: makeFrames(i + 1, i),
      hud: {
        label: extra ? '补最后一位' : '第 ' + (i + 1) + ' 位',
        value: aText + ' + ' + bText + ' + ' + round.carry + ' = ' + round.sum
      },
      line: [7, 10]
        .concat(round.av == null ? [] : [11])
        .concat(round.bv == null ? [] : [12]),
      explain: extra
        ? '<code>add(null, null, 1)</code> 入栈：链表都已走完，但进位是 1，仍要创建一位。'
        : '<code>add(l1, l2, ' + round.carry + ')</code> 入栈：计算 ' +
          aText + ' + ' + bText + ' + ' + round.carry + ' = ' + round.sum + '。'
    });

    const nextA = i + 1 < a.length ? a[i + 1] : null;
    const nextB = i + 1 < b.length ? b[i + 1] : null;

    pushState({
      activeA: round.av == null ? null : i,
      activeB: round.bv == null ? null : i,
      created: i + 1,
      activeResult: i,
      linkedFrom: null,
      pointers: sourcePointers(
        round.av == null ? null : i,
        round.bv == null ? null : i,
        round.nextCarry,
        i + 1
      ),
      frames: makeFrames(i + 1, i),
      hud: { label: '创建节点', value: round.digit + '，进位 ' + round.nextCarry },
      line: [13, 14, 15, 16, 17],
      explain: '创建节点 <code>new ListNode(' + round.digit + ')</code>，然后递归调用 <code>add(' +
        (nextA == null ? 'null' : nextA) + ', ' + (nextB == null ? 'null' : nextB) + ', ' +
        round.nextCarry + ')</code>；当前节点的 <code>next</code> 要等递归返回后再接上。'
    });
  });

  pushState({
    allDone: true,
    created: digits.length,
    activeResult: null,
    linkedFrom: null,
    pointers: sourcePointers(null, null, 0, digits.length),
    frames: makeFrames(totalCalls, rounds.length, 'base'),
    hud: { label: '递归边界', value: 'return null' },
    line: [7, 8],
    explain: '调用 <code>add(null, null, 0)</code>：两条链表都为空且 <code>carry == 0</code>，' +
      '返回 <code>null</code>，递归开始回溯。'
  });

  for (let i = rounds.length - 1; i >= 0; i--) {
    const round = rounds[i];
    const nextDigit = i + 1 < digits.length ? digits[i + 1] : null;

    pushState({
      allDone: true,
      created: digits.length,
      activeResult: i,
      linkedFrom: i,
      pointers: [{ key: 'ret', text: '返回 ' + round.digit, cls: 'newhead', node: rId(i) }],
      frames: makeFrames(totalCalls, i, 'active', i),
      hud: { label: '回溯', value: 'f' + (i + 1) + ' 返回 ' + round.digit },
      line: [14, 19],
      explain: i === rounds.length - 1
        ? '下一层返回 <code>null</code>，所以节点 ' + round.digit +
          ' 的 <code>next = null</code>；<code>f' + (i + 1) + '</code> 返回节点 ' + round.digit + '。'
        : '下一层返回节点 ' + nextDigit + '，接到节点 ' + round.digit +
          ' 的 <code>next</code> 上；<code>f' + (i + 1) + '</code> 返回节点 ' + round.digit + '。'
    });
  }

  pushState({
    allDone: true,
    final: true,
    created: digits.length,
    activeResult: null,
    linkedFrom: 0,
    pointers: [{ key: 'head', text: 'head = ' + digits[0], cls: 'newhead', node: rId(0) }],
    frames: makeFrames(totalCalls, null, null, -1),
    hud: { label: '完成', value: outputText(digits) },
    line: [3, 19],
    explain: '所有递归调用返回，结果链表为 ' + outputText(digits) + '；节点 ' + digits[0] +
      ' 就是 <code>add(l1, l2, 0)</code> 返回的头节点。'
  });

  return states;
}

/* ───────────────── Java 代码 ───────────────── */

const CODE_ITERATIVE = [
  'class Solution {',
  '    public ListNode addTwoNumbers(ListNode l1, ListNode l2) {',
  '        ListNode dummy = new ListNode(0);',
  '        ListNode tail = dummy;',
  '        int carry = 0;',
  '',
  '        while (l1 != null || l2 != null || carry != 0) {',
  '            int sum = carry;',
  '            if (l1 != null) {',
  '                sum += l1.val;',
  '                l1 = l1.next;',
  '            }',
  '            if (l2 != null) {',
  '                sum += l2.val;',
  '                l2 = l2.next;',
  '            }',
  '            carry = sum / 10;',
  '            tail.next = new ListNode(sum % 10);',
  '            tail = tail.next;',
  '        }',
  '        return dummy.next;',
  '    }',
  '}'
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    public ListNode addTwoNumbers(ListNode l1, ListNode l2) {',
  '        return add(l1, l2, 0);',
  '    }',
  '',
  '    private ListNode add(ListNode l1, ListNode l2, int carry) {',
  '        if (l1 == null && l2 == null && carry == 0) {',
  '            return null;',
  '        }',
  '        int sum = carry;',
  '        if (l1 != null) sum += l1.val;',
  '        if (l2 != null) sum += l2.val;',
  '        ListNode node = new ListNode(sum % 10);',
  '        node.next = add(',
  '            l1 == null ? null : l1.next,',
  '            l2 == null ? null : l2.next,',
  '            sum / 10',
  '        );',
  '        return node;',
  '    }',
  '}'
];

/* ───────────────── 用例与导出 ───────────────── */

function makeIterativeCase(item) {
  const digits = planRounds(item.a, item.b).map(function (round) { return round.digit; });
  return {
    label: item.label,
    input: inputText(item.a, item.b),
    output: outputText(digits),
    scene: makeScene(item.a, item.b, digits),
    states: buildIterative(item.a, item.b)
  };
}

const RECURSIVE_ITEM = CASES[0];
const RECURSIVE_DIGITS = planRounds(RECURSIVE_ITEM.a, RECURSIVE_ITEM.b)
  .map(function (round) { return round.digit; });

export default {
  id: 2,
  slug: 'add-two-numbers',
  title: '两数相加',
  englishTitle: 'Add Two Numbers',
  difficulty: '中等',
  tags: ['链表', '数学', '递归'],
  example: {
    input: inputText(CASES[0].a, CASES[0].b),
    output: outputText(RECURSIVE_DIGITS)
  },
  solutions: [
    {
      id: 'iterative-carry',
      num: '01',
      tabLabel: '竖式模拟',
      tabSmall: 'carry',
      title: '哑节点 + 进位模拟',
      sub: '逐位相加 / dummy 固定结果头',
      file: '方法一 / carry',
      time: 'O(max(m, n))',
      space: 'O(1)',
      idea: '同步遍历两条链表，逐位求和并把进位带到下一位；用 dummy 固定结果链表头。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '原链表 next' },
        { kind: 'built', label: '结果链表' }
      ],
      code: CODE_ITERATIVE,
      cases: CASES.map(makeIterativeCase)
    },
    {
      id: 'recursive-carry',
      num: '02',
      tabLabel: '递归法',
      tabSmall: 'recursion',
      title: '递归处理进位',
      sub: '先建当前节点 / 回溯时接上 next',
      file: '方法二 / recursion',
      time: 'O(max(m, n))',
      space: 'O(max(m, n))',
      idea: '每层先算出当前位并用 carry 递归处理剩余数字，回溯时把下一层结果接到 node.next。',
      speed: 980,
      legend: [
        { kind: 'fwd', label: '原链表 next' },
        { kind: 'built', label: '结果链表' }
      ],
      scene: makeScene(RECURSIVE_ITEM.a, RECURSIVE_ITEM.b, RECURSIVE_DIGITS),
      code: CODE_RECURSIVE,
      states: buildRecursive(RECURSIVE_ITEM.a, RECURSIVE_ITEM.b)
    }
  ]
};
