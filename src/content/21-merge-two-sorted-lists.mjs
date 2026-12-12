const A_VALUES = [1, 2, 4];
const B_VALUES = [1, 3, 4];
const TOTAL = A_VALUES.length + B_VALUES.length;

const SRC_X = [25, 36, 47];
const MERGED_X = [25, 36, 47, 58, 69, 80];
const DUMMY_X = 14;
const Y_A = 24;
const Y_B = 46;
const Y_MERGED = 78;

function aId(index) {
  return 'a' + (index + 1);
}

function bId(index) {
  return 'b' + (index + 1);
}

function aVal(index) {
  return A_VALUES[index];
}

function bVal(index) {
  return B_VALUES[index];
}

function nodeVal(id) {
  return id.charAt(0) === 'a'
    ? A_VALUES[Number(id.slice(1)) - 1]
    : B_VALUES[Number(id.slice(1)) - 1];
}

/* ───────────────── 方法一：哑节点 + 尾指针迭代 ───────────────── */

function buildIterative() {
  const states = [];
  let ai = 0;
  let bj = 0;
  let merged = [];
  let tailId = 'dummy';

  function isTaken(id) {
    return merged.indexOf(id) !== -1;
  }

  function makeNodes(opts) {
    const compareA = opts && opts.compareA;
    const compareB = opts && opts.compareB;
    const latest = opts && opts.latest;
    const headId = opts && opts.headId;
    const nodes = {};

    for (let i = 0; i < A_VALUES.length; i++) {
      const id = aId(i);
      const slot = merged.indexOf(id);
      if (slot !== -1) {
        let cls = 'done';
        if (id === latest) cls += ' active';
        if (id === headId) cls += ' new-head';
        nodes[id] = { x: MERGED_X[slot], y: Y_MERGED, state: cls };
      } else {
        let cls = 'idle';
        if (compareA === i) cls = 'active';
        nodes[id] = { x: SRC_X[i], y: Y_A, state: cls };
      }
    }

    for (let j = 0; j < B_VALUES.length; j++) {
      const id = bId(j);
      const slot = merged.indexOf(id);
      if (slot !== -1) {
        let cls = 'done';
        if (id === latest) cls += ' active';
        if (id === headId) cls += ' new-head';
        nodes[id] = { x: MERGED_X[slot], y: Y_MERGED, state: cls };
      } else {
        let cls = 'idle';
        if (compareB === j) cls = 'ahead';
        nodes[id] = { x: SRC_X[j], y: Y_B, state: cls };
      }
    }

    nodes.dummy = {
      x: DUMMY_X,
      y: Y_MERGED,
      state: tailId === 'dummy' ? 'ghost target' : 'ghost'
    };
    return nodes;
  }

  function makeEdges() {
    const out = [];

    for (let i = 0; i < A_VALUES.length - 1; i++) {
      if (!isTaken(aId(i)) && !isTaken(aId(i + 1))) {
        out.push({ from: aId(i), to: aId(i + 1), kind: 'fwd' });
      }
    }
    for (let j = 0; j < B_VALUES.length - 1; j++) {
      if (!isTaken(bId(j)) && !isTaken(bId(j + 1))) {
        out.push({ from: bId(j), to: bId(j + 1), kind: 'fwd' });
      }
    }

    let prev = 'dummy';
    merged.forEach(function (id) {
      out.push({ from: prev, to: id, kind: 'built' });
      prev = id;
    });

    return out;
  }

  function makePointers(opts) {
    const out = [];
    const showLists = !opts || opts.lists !== false;

    if (showLists) {
      if (ai < A_VALUES.length) {
        out.push({ key: 'list1', text: 'list1 = ' + aVal(ai), cls: 'head', node: aId(ai) });
      } else {
        out.push({ key: 'list1', text: 'list1 = null', cls: 'head', node: null, unboundX: 90, yPct: Y_A });
      }
      if (bj < B_VALUES.length) {
        out.push({ key: 'list2', text: 'list2 = ' + bVal(bj), cls: 'right', node: bId(bj) });
      } else {
        out.push({ key: 'list2', text: 'list2 = null', cls: 'right', node: null, unboundX: 90, yPct: Y_B });
      }
    }

    if (!opts || opts.tail !== false) {
      out.push({
        key: 'tail',
        text: 'tail = ' + (tailId === 'dummy' ? 'dummy' : nodeVal(tailId)),
        cls: 'curr',
        node: tailId
      });
    }

    if (opts && opts.head) {
      const id = merged[0];
      out.push({ key: 'head', text: 'head = ' + nodeVal(id), cls: 'head', node: id });
    }

    return out;
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts),
      edges: makeEdges(),
      pointers: makePointers(opts),
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  push({
    hud: { label: '已合并', value: '0 / ' + TOTAL },
    line: [3, 4],
    explain: '初始化：哑节点 <code>dummy</code> 固定结果链表的头，<code>tail</code> 指向已合并部分的尾部；' +
      '<code>list1</code>、<code>list2</code> 分别指向两个有序链表的头。'
  });

  while (ai < A_VALUES.length && bj < B_VALUES.length) {
    const av = aVal(ai);
    const bv = bVal(bj);
    const takeA = av <= bv;

    push({
      compareA: ai,
      compareB: bj,
      hud: { label: '比较', value: av + (takeA ? ' ≤ ' : ' > ') + bv },
      line: [6, 7],
      explain: '比较两个链表头：<code>list1.val = ' + av + '</code> ' + (takeA ? '≤' : '>') +
        ' <code>list2.val = ' + bv + '</code>，' +
        (takeA ? '走 if 分支，接上 list1 的节点。' : '走 else 分支，接上 list2 的节点。')
    });

    if (takeA) {
      const id = aId(ai);
      merged.push(id);
      tailId = id;
      ai += 1;

      push({
        latest: id,
        hud: { label: '已合并', value: merged.length + ' / ' + TOTAL },
        line: [8, 9, 14],
        explain: '执行 <code>tail.next = list1</code>，把节点 ' + av + ' 挂到结果尾部；' +
          '随后 <code>list1 = list1.next</code>' +
          (ai < A_VALUES.length ? ' 指向节点 ' + aVal(ai) : ' 变为 null') +
          '，<code>tail</code> 后移到刚接上的节点。'
      });
    } else {
      const id = bId(bj);
      merged.push(id);
      tailId = id;
      bj += 1;

      push({
        latest: id,
        hud: { label: '已合并', value: merged.length + ' / ' + TOTAL },
        line: [11, 12, 14],
        explain: '执行 <code>tail.next = list2</code>，把节点 ' + bv + ' 挂到结果尾部；' +
          '随后 <code>list2 = list2.next</code>' +
          (bj < B_VALUES.length ? ' 指向节点 ' + bVal(bj) : ' 变为 null') +
          '，<code>tail</code> 后移到刚接上的节点。'
      });
    }
  }

  const list1Empty = ai >= A_VALUES.length;

  push({
    hud: { label: '循环结束', value: list1Empty ? 'list1 为空' : 'list2 为空' },
    line: [6],
    explain: (list1Empty ? '<code>list1 == null</code>' : '<code>list2 == null</code>') +
      '，<code>while</code> 条件不再成立，循环结束；剩下的一条链表本身有序，可以整体接到尾部。'
  });

  const rest = [];
  for (let i = ai; i < A_VALUES.length; i++) rest.push(aId(i));
  for (let j = bj; j < B_VALUES.length; j++) rest.push(bId(j));

  rest.forEach(function (id) {
    merged.push(id);
  });
  tailId = rest[rest.length - 1];

  push({
    lists: false,
    latest: tailId,
    hud: { label: '已合并', value: merged.length + ' / ' + TOTAL },
    line: [16],
    explain: '执行 <code>tail.next = ' + (list1Empty ? 'list2' : 'list1') + '</code>，把剩下的节点 ' +
      rest.map(nodeVal).join('、') + ' 整体接上；不需要再逐个比较，结果链表已经有序。'
  });

  push({
    lists: false,
    tail: false,
    head: true,
    headId: merged[0],
    hud: { label: '完成', value: merged.length + ' 个节点' },
    line: [17],
    explain: '返回 <code>dummy.next</code>，合并后的链表为 ' +
      merged.map(nodeVal).join(' → ') + '；<code>dummy</code> 只是占位节点，不参与最终结果。'
  });

  return states;
}

/* ───────────────── 方法二：递归 ───────────────── */

const FINAL_ORDER = ['a1', 'b1', 'a2', 'b2', 'a3', 'b3'];
const REC_X = [25, 36, 47, 58, 69, 80];

const CALLS = [
  { ai: 0, bj: 0 },
  { ai: 1, bj: 0 },
  { ai: 1, bj: 1 },
  { ai: 2, bj: 1 },
  { ai: 2, bj: 2 },
  { ai: 3, bj: 2 }
];

const PAGE = [
  { k: 0, takeA: true },
  { k: 1, takeA: false },
  { k: 2, takeA: true },
  { k: 3, takeA: false },
  { k: 4, takeA: true }
];

function buildRecursive() {
  const states = [];
  const placed = new Set();

  function argText(ai, bj) {
    const a = ai < A_VALUES.length ? String(aVal(ai)) : 'null';
    const b = bj < B_VALUES.length ? String(bVal(bj)) : 'null';
    return a + ', ' + b;
  }

  function makeNodes(opts) {
    const activeA = opts && opts.activeA;
    const activeB = opts && opts.activeB;
    const headId = opts && opts.headId;
    const nodes = {};

    function make(id, sourceIndex, isA) {
      const slot = FINAL_ORDER.indexOf(id);
      if (placed.has(id)) {
        let cls = 'done';
        if (id === headId) cls += ' new-head';
        nodes[id] = { x: REC_X[slot], y: Y_MERGED, state: cls };
      } else {
        let cls = 'idle';
        if (id === activeA) cls = 'active';
        else if (id === activeB) cls = 'ahead';
        nodes[id] = { x: SRC_X[sourceIndex], y: isA ? Y_A : Y_B, state: cls };
      }
    }

    A_VALUES.forEach(function (_, i) { make(aId(i), i, true); });
    B_VALUES.forEach(function (_, j) { make(bId(j), j, false); });
    return nodes;
  }

  function makeEdges() {
    const out = [];

    for (let i = 0; i < A_VALUES.length - 1; i++) {
      if (!placed.has(aId(i)) && !placed.has(aId(i + 1))) {
        out.push({ from: aId(i), to: aId(i + 1), kind: 'fwd' });
      }
    }
    for (let j = 0; j < B_VALUES.length - 1; j++) {
      if (!placed.has(bId(j)) && !placed.has(bId(j + 1))) {
        out.push({ from: bId(j), to: bId(j + 1), kind: 'fwd' });
      }
    }

    for (let k = 0; k < FINAL_ORDER.length - 1; k++) {
      if (placed.has(FINAL_ORDER[k]) && placed.has(FINAL_ORDER[k + 1])) {
        out.push({ from: FINAL_ORDER[k], to: FINAL_ORDER[k + 1], kind: 'built' });
      }
    }

    return out;
  }

  function makeFrames(opts) {
    const frames = [];
    for (let k = 0; k < opts.shown; k++) {
      const call = CALLS[k];
      let status = 'waiting';
      if (opts.returnedFrom != null && k > opts.returnedFrom) status = 'returned';
      if (opts.activeIndex === k) status = opts.activeStatus || 'active';
      frames.push({
        key: 'f' + (k + 1),
        name: 'f' + (k + 1),
        sub: argText(call.ai, call.bj),
        status: status
      });
    }
    return frames;
  }

  function listPointers(ai, bj) {
    const out = [];
    if (ai < A_VALUES.length) {
      out.push({ key: 'list1', text: 'list1 = ' + aVal(ai), cls: 'head', node: aId(ai) });
    } else {
      out.push({ key: 'list1', text: 'list1 = null', cls: 'head', node: null, unboundX: 90, yPct: Y_A });
    }
    if (bj < B_VALUES.length) {
      out.push({ key: 'list2', text: 'list2 = ' + bVal(bj), cls: 'right', node: bId(bj) });
    } else {
      out.push({ key: 'list2', text: 'list2 = null', cls: 'right', node: null, unboundX: 90, yPct: Y_B });
    }
    return out;
  }

  function retPointer(id) {
    return { key: 'ret', text: '返回 ' + nodeVal(id), cls: 'newhead', node: id };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts),
      edges: makeEdges(),
      pointers: opts.pointers,
      frames: makeFrames(opts.frame),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  PAGE.forEach(function (page, index) {
    const call = CALLS[index];
    push({
      activeA: aId(call.ai),
      activeB: bId(call.bj),
      pointers: listPointers(call.ai, call.bj),
      frame: { shown: index + 1, activeIndex: index },
      hud: { label: '递归深度', value: (index + 1) + ' / ' + CALLS.length },
      line: page.takeA ? [9, 10] : [9, 13],
      explain: '进入 f' + (index + 1) + '(' + argText(call.ai, call.bj) + ')：比较 <code>' +
        aVal(call.ai) + '</code> 与 <code>' + bVal(call.bj) + '</code>，' +
        (page.takeA
          ? 'list1.val ≤ list2.val，走 if 分支，递归合并后半部分。'
          : 'list1.val > list2.val，走 else 分支，递归合并后半部分。')
    });
  });

  placed.add('b3');
  push({
    activeB: 'b3',
    headId: 'b3',
    pointers: listPointers(3, 2),
    frame: { shown: 6, activeIndex: 5, activeStatus: 'base' },
    hud: { label: '递归边界', value: 'list1 == null' },
    line: [3, 4],
    explain: '进入 f6(null, 4)：<code>list1 == null</code>，直接返回 <code>list2</code>（节点 4）。' +
      '它将成为合并结果的最后一个节点。'
  });

  for (let k = PAGE.length - 1; k >= 0; k--) {
    const page = PAGE[k];
    const call = CALLS[k];
    const id = page.takeA ? aId(call.ai) : bId(call.bj);
    placed.add(id);

    push({
      headId: id,
      pointers: [retPointer(id)],
      frame: { shown: 6, activeIndex: k, returnedFrom: k },
      hud: { label: '回溯进度', value: (PAGE.length - k) + ' / ' + PAGE.length },
      line: page.takeA ? [10, 11] : [13, 14],
      explain: 'f' + (k + 1) + ' 回溯：递归结果已经返回，令 <code>' +
        (page.takeA ? 'list1' : 'list2') + '.next</code> 指向它，再把 ' +
        (page.takeA ? 'list1' : 'list2') + ' 的节点 ' + nodeVal(id) +
        ' 作为新的结果头返回。'
    });
  }

  push({
    headId: 'a1',
    pointers: [{ key: 'head', text: 'head = 1', cls: 'head', node: 'a1' }],
    frame: { shown: 6, activeIndex: -1, returnedFrom: -1 },
    hud: { label: '完成', value: CALLS.length + ' 次调用' },
    line: [11],
    explain: '所有递归调用返回，合并后的链表为 ' +
      FINAL_ORDER.map(nodeVal).join(' → ') + '，返回头节点 a1。'
  });

  return states;
}

/* ───────────────── Java 代码 ───────────────── */

const CODE_ITERATIVE = [
  'class Solution {',
  '    public ListNode mergeTwoLists(ListNode list1, ListNode list2) {',
  '        ListNode dummy = new ListNode(0);',
  '        ListNode tail = dummy;',
  '',
  '        while (list1 != null && list2 != null) {',
  '            if (list1.val <= list2.val) {',
  '                tail.next = list1;',
  '                list1 = list1.next;',
  '            } else {',
  '                tail.next = list2;',
  '                list2 = list2.next;',
  '            }',
  '            tail = tail.next;',
  '        }',
  '        tail.next = (list1 != null) ? list1 : list2;',
  '        return dummy.next;',
  '    }',
  '}'
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    public ListNode mergeTwoLists(ListNode list1, ListNode list2) {',
  '        if (list1 == null) {',
  '            return list2;',
  '        }',
  '        if (list2 == null) {',
  '            return list1;',
  '        }',
  '        if (list1.val <= list2.val) {',
  '            list1.next = mergeTwoLists(list1.next, list2);',
  '            return list1;',
  '        } else {',
  '            list2.next = mergeTwoLists(list1, list2.next);',
  '            return list2;',
  '        }',
  '    }',
  '}'
];

export default {
  id: 21,
  slug: 'merge-two-sorted-lists',
  title: '合并两个有序链表',
  englishTitle: 'Merge Two Sorted Lists',
  difficulty: '简单',
  tags: ['链表', '递归'],
  example: {
    input: 'list1 = [1,2,4], list2 = [1,3,4]',
    output: '1 → 1 → 2 → 3 → 4 → 4'
  },
  solutions: [
    {
      id: 'iterative-dummy',
      num: '01',
      tabLabel: '哑节点迭代',
      tabSmall: 'dummy',
      title: '哑节点 + 尾指针迭代',
      sub: '逐个比较挂接 / 剩余链表整体接上',
      file: '方法一 / dummy',
      time: 'O(n + m)',
      space: 'O(1)',
      idea: '用 dummy 固定结果头，tail 指向已合并尾部，每轮把较小头节点接到 tail 后面。',
      speed: 950,
      legend: [{ kind: 'fwd', label: '未合并 next' }, { kind: 'built', label: '已合并' }],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'a1', value: 1 },
          { id: 'a2', value: 2 },
          { id: 'a3', value: 4 },
          { id: 'b1', value: 1 },
          { id: 'b2', value: 3 },
          { id: 'b3', value: 4 },
          { id: 'dummy', ghost: true, label: 'D' }
        ],
        rowLabels: [
          { text: 'list1', top: Y_A, cls: 'origin-label' },
          { text: 'list2', top: Y_B, cls: 'origin-label' },
          { text: '合并结果', top: Y_MERGED, cls: 'new-label' }
        ]
      },
      code: CODE_ITERATIVE,
      states: buildIterative()
    },
    {
      id: 'recursive',
      num: '02',
      tabLabel: '递归法',
      tabSmall: 'recursion',
      title: '递归合并',
      sub: '比较头节点 / 递归处理剩余部分',
      file: '方法二 / recursion',
      time: 'O(n + m)',
      space: 'O(n + m)',
      idea: '每次比较两个头节点，把较小者指向其余部分的递归合并结果。',
      speed: 900,
      legend: [{ kind: 'fwd', label: '未处理 next' }, { kind: 'built', label: '已接好' }],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'a1', value: 1 },
          { id: 'a2', value: 2 },
          { id: 'a3', value: 4 },
          { id: 'b1', value: 1 },
          { id: 'b2', value: 3 },
          { id: 'b3', value: 4 }
        ],
        rowLabels: [
          { text: 'list1', top: Y_A, cls: 'origin-label' },
          { text: 'list2', top: Y_B, cls: 'origin-label' },
          { text: '合并结果', top: Y_MERGED, cls: 'new-label' }
        ]
      },
      code: CODE_RECURSIVE,
      states: buildRecursive()
    }
  ]
};
