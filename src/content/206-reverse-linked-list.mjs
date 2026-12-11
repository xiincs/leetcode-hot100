const XS_0 = [25, 38, 51, 64, 77];
const XS_1 = [24, 37, 50, 63, 76];
const XS_3 = [26, 38, 50, 62, 74];
const Y_0 = 58;
const Y_TOP_1 = 30;
const Y_BOTTOM_1 = 73;
const Y_3 = 63;

const num = id => Number(String(id).slice(1));

function buildIterative() {
  const states = [];
  const processed = new Set();
  let prevNode = null;
  let currNode = 'n1';
  let nextNode = null;
  let nextVisible = false;

  function makeNodes() {
    const nodes = {};
    for (let v = 1; v <= 5; v++) {
      const id = 'n' + v;
      let cls = processed.has(id) ? 'done' : 'idle';
      if (id === currNode) cls += ' active';
      if (nextVisible && id === nextNode && id !== currNode) cls += ' ahead';
      nodes[id] = { x: XS_0[v - 1], y: Y_0, state: cls.trim() };
    }
    nodes.nullL = { x: 10, y: Y_0, state: prevNode === null ? 'ghost target' : 'ghost' };
    return nodes;
  }

  function makeEdges() {
    const out = [];
    for (let v = 1; v <= 5; v++) {
      const id = 'n' + v;
      if (processed.has(id)) out.push({ from: id, to: v === 1 ? 'nullL' : 'n' + (v - 1), kind: 'rev' });
      else if (v < 5) out.push({ from: id, to: 'n' + (v + 1), kind: 'fwd' });
    }
    return out;
  }

  function makePointers() {
    const out = [
      { key: 'prev', text: 'prev = ' + (prevNode ? num(prevNode) : 'null'), cls: 'prev', node: prevNode || 'nullL' },
      { key: 'curr', text: 'curr = ' + (currNode ? num(currNode) : 'null'), cls: 'curr', node: currNode, unboundX: 91, yRef: 'n5' }
    ];
    if (nextVisible) {
      out.push({ key: 'next', text: 'next = ' + (nextNode ? num(nextNode) : 'null'), cls: 'next', node: nextNode, unboundX: 91, yRef: 'n5' });
    }
    return out;
  }

  function push(line, explain) {
    states.push({
      nodes: makeNodes(),
      edges: makeEdges(),
      pointers: makePointers(),
      frames: [],
      hud: { label: '已反转', value: processed.size + ' / 5' },
      line,
      explain
    });
  }

  push([3, 4], '初始化：<code>prev = null</code>，<code>curr = head</code>，准备逐节点反转 next 指针。');

  for (let v = 1; v <= 5; v++) {
    const id = 'n' + v;
    const nextId = v < 5 ? 'n' + (v + 1) : null;
    const nextText = nextId ? String(num(nextId)) : 'null';

    nextVisible = true;
    nextNode = nextId;
    push([7], '第 ' + v + ' 轮：先保存 <code>next = ' + nextText + '</code>，防止反转后找不到后继。');

    processed.add(id);
    push([8], '反转指针：<code>' + v + '.next = ' + (prevNode ? num(prevNode) : 'null') + '</code>，当前节点的 next 已掉头。');

    prevNode = id;
    currNode = nextId;
    nextVisible = false;
    push([9, 10], '<code>prev</code> 与 <code>curr</code> 后移：prev = ' + v + '，curr = ' + (currNode ? num(currNode) : 'null') + '。');
  }

  nextVisible = false;
  const finalNodes = makeNodes();
  finalNodes.n5.state = 'done new-head';
  states.push({
    nodes: finalNodes,
    edges: makeEdges(),
    pointers: [
      { key: 'prev', text: 'prev = 5', cls: 'prev', node: 'n5' },
      { key: 'curr', text: 'curr = null', cls: 'curr', node: null, unboundX: 91, yRef: 'n5' }
    ],
    frames: [],
    hud: { label: '完成', value: '5 / 5' },
    line: [12],
    explain: '循环结束：<code>curr == null</code>，返回 <code>prev</code>；节点 5 成为反转后的新头节点。'
  });

  return states;
}

function buildHeadInsertion() {
  const states = [];
  const TOP_X = XS_1;
  const BOTTOM_X = XS_1.slice();
  let inserted = 0;

  function makeNodes(opts) {
    const activeTop = opts.activeTop || null;
    const activeBottom = opts.activeBottom || null;
    const aheadTop = opts.aheadTop || null;
    const newHeadFinal = !!opts.newHeadFinal;
    const nodes = {};

    for (let v = 1; v <= 5; v++) {
      let x, y, cls;
      if (v <= inserted) {
        x = BOTTOM_X[inserted - v];
        y = Y_BOTTOM_1;
        cls = 'done';
        if (v === activeBottom) cls += ' active';
      } else {
        x = TOP_X[v - 1];
        y = Y_TOP_1;
        cls = 'idle';
        if (v === activeTop) cls = 'active';
        else if (v === aheadTop) cls = 'ahead';
      }
      if (newHeadFinal && v === 5) cls += ' new-head';
      nodes['n' + v] = { x, y, state: cls.trim() };
    }

    nodes.ghostB = {
      x: BOTTOM_X[0],
      y: Y_BOTTOM_1,
      state: inserted === 0 ? 'ghost' : 'ghost is-hidden'
    };
    return nodes;
  }

  function makeEdges() {
    const out = [];
    for (let v = inserted + 1; v <= 4; v++) {
      out.push({ from: 'n' + v, to: 'n' + (v + 1), kind: 'fwd' });
    }
    for (let v = inserted; v >= 2; v--) {
      out.push({ from: 'n' + v, to: 'n' + (v - 1), kind: 'built' });
    }
    return out;
  }

  function makePointers(headVal, newHeadVal) {
    const out = [];
    if (headVal === null) {
      out.push({ key: 'head', text: 'head = null', cls: 'head', node: null, unboundX: 76, yPct: Y_TOP_1 });
    } else {
      out.push({ key: 'head', text: 'head = ' + headVal, cls: 'head', node: 'n' + headVal });
    }
    if (newHeadVal === null) {
      out.push({ key: 'newHead', text: 'newHead = null', cls: 'newhead', node: 'ghostB' });
    } else {
      out.push({ key: 'newHead', text: 'newHead = ' + newHeadVal, cls: 'newhead', node: 'n' + newHeadVal });
    }
    return out;
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts),
      edges: makeEdges(),
      pointers: makePointers(opts.headVal, opts.newHeadVal),
      frames: [],
      hud: opts.hud || { label: '已头插', value: inserted + ' / 5' },
      line: opts.line,
      explain: opts.explain
    });
  }

  push({
    headVal: 1,
    newHeadVal: null,
    line: [3],
    explain: '初始化：<code>newHead = null</code>，<code>head</code> 指向节点 1。下面不断摘下头节点，头插到新链表。'
  });

  for (let v = 1; v <= 5; v++) {
    const nextVal = v < 5 ? v + 1 : null;
    const headBefore = v;

    push({
      activeTop: headBefore,
      aheadTop: nextVal,
      headVal: headBefore,
      newHeadVal: inserted > 0 ? inserted : null,
      line: [6],
      explain: '先保存 <code>next = ' + (nextVal === null ? 'null' : nextVal) + '</code>，否则摘下节点 ' + headBefore + ' 后会丢失剩余链表。'
    });

    inserted = v;
    push({
      activeBottom: v,
      aheadTop: nextVal,
      headVal: nextVal,
      newHeadVal: v,
      line: [7, 8, 9],
      explain: '把节点 ' + v + ' 头插到新链表最前面：<code>newHead = ' + v + '</code>；随后 <code>head = ' + (nextVal === null ? 'null' : nextVal) + '</code>。'
    });
  }

  push({
    newHeadFinal: true,
    headVal: null,
    newHeadVal: 5,
    hud: { label: '完成', value: '5 / 5' },
    line: [11],
    explain: '原链表已清空，<code>head == null</code>；新链表为 5 → 4 → 3 → 2 → 1，返回 <code>newHead</code>。'
  });

  return states;
}

function buildRecursive() {
  const states = [];
  const reversed = new Set();
  const cut = new Set();
  let newHeadKnown = false;
  let depth = 1;
  let headVal = 1;

  function makeNodes(mode, current) {
    const nodes = {};
    for (let v = 1; v <= 5; v++) {
      let cls = 'idle';
      if (mode === 'descend' && v === current) cls = 'active';
      else if (mode === 'base' && v === 5) cls = 'new-head';
      else if (mode === 'unwind') {
        if (v > current) cls = v === 5 ? 'new-head' : 'done';
        else if (v === current) cls = 'active';
      } else if (mode === 'final') {
        cls = v === 5 ? 'done new-head' : 'done';
      }
      nodes['n' + v] = { x: XS_3[v - 1], y: Y_3, state: cls };
    }
    return nodes;
  }

  function makeEdges() {
    const out = [];
    for (let v = 1; v <= 4; v++) {
      if (!cut.has(v)) out.push({ from: 'n' + v, to: 'n' + (v + 1), kind: 'fwd' });
      if (reversed.has(v)) out.push({ from: 'n' + (v + 1), to: 'n' + v, kind: 'rev' });
    }
    return out;
  }

  function makePointers() {
    const out = [];
    if (headVal !== null) out.push({ key: 'head', text: 'head = ' + headVal, cls: 'head', node: 'n' + headVal });
    if (newHeadKnown) out.push({ key: 'newHead', text: 'newHead = 5', cls: 'newhead', node: 'n5' });
    return out;
  }

  function makeFrames(mode, current) {
    const frames = [];
    const max = (mode === 'unwind' || mode === 'final') ? 5 : depth;
    for (let j = 1; j <= max; j++) {
      let status = 'waiting';
      let sub = 'head = ' + j;
      if (mode === 'descend' && j === current) status = 'active';
      if (mode === 'base') {
        if (j === 5) { status = 'base'; sub = 'return 5'; }
      }
      if (mode === 'unwind') {
        if (j < current) status = 'waiting';
        else if (j === current) status = 'active';
        else { status = 'returned'; sub = 'return 5'; }
      }
      if (mode === 'final') { status = 'returned'; sub = 'return 5'; }
      frames.push({ key: 'f' + j, name: 'f(' + j + ')', sub, status });
    }
    return frames;
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.mode, opts.current),
      edges: makeEdges(),
      pointers: makePointers(),
      frames: makeFrames(opts.mode, opts.current),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  push({
    mode: 'descend',
    current: 1,
    hud: { label: '递归深度', value: '1 / 5' },
    line: [3],
    explain: '<code>reverseList(1)</code> 入栈，检查是否到达递归边界。'
  });

  for (let k = 2; k <= 5; k++) {
    depth = k;
    headVal = k;
    push({
      mode: 'descend',
      current: k,
      hud: { label: '递归深度', value: k + ' / 5' },
      line: [6],
      explain: '调用 <code>reverseList(' + k + ')</code>，递归栈加深到第 ' + k + ' 层。'
    });
  }

  newHeadKnown = true;
  headVal = 5;
  push({
    mode: 'base',
    current: 5,
    hud: { label: '递归深度', value: '5 / 5' },
    line: [3, 4],
    explain: '到达最深层：节点 5 的 <code>next == null</code>，直接返回节点 5，它将成为新头节点。'
  });

  for (let h = 4; h >= 1; h--) {
    depth = 5;
    headVal = h;
    reversed.add(h);
    const progress = (5 - h) + ' / 4';
    push({
      mode: 'unwind',
      current: h,
      hud: { label: '回溯进度', value: progress },
      line: [7],
      explain: '回溯到节点 ' + h + '：<code>' + (h + 1) + '.next = ' + h + '</code>，先建立反向连接（此刻会短暂成环）。'
    });

    cut.add(h);
    push({
      mode: 'unwind',
      current: h,
      hud: { label: '回溯进度', value: progress },
      line: [8, 9],
      explain: '<code>' + h + '.next = null</code> 切断原来的正向边，避免成环；本层返回 <code>newHead</code>。'
    });
  }

  headVal = null;
  push({
    mode: 'final',
    current: null,
    hud: { label: '完成', value: 'newHead = 5' },
    line: [9],
    explain: '所有递归层返回，链表变为 5 → 4 → 3 → 2 → 1，<code>newHead = 5</code>，反转完成。'
  });

  return states;
}

const ITERATIVE_CODE = [
  'class Solution {',
  '    public ListNode reverseList(ListNode head) {',
  '        ListNode prev = null;',
  '        ListNode curr = head;',
  '',
  '        while (curr != null) {',
  '            ListNode next = curr.next;',
  '            curr.next = prev;',
  '            prev = curr;',
  '            curr = next;',
  '        }',
  '        return prev;',
  '    }',
  '}'
];

const HEAD_CODE = [
  'class Solution {',
  '    public ListNode reverseList(ListNode head) {',
  '        ListNode newHead = null;',
  '',
  '        while (head != null) {',
  '            ListNode next = head.next;',
  '            head.next = newHead;',
  '            newHead = head;',
  '            head = next;',
  '        }',
  '        return newHead;',
  '    }',
  '}'
];

const RECURSIVE_CODE = [
  'class Solution {',
  '    public ListNode reverseList(ListNode head) {',
  '        if (head == null || head.next == null) {',
  '            return head;',
  '        }',
  '        ListNode newHead = reverseList(head.next);',
  '        head.next.next = head;',
  '        head.next = null;',
  '        return newHead;',
  '    }',
  '}'
];

export default {
  id: 206,
  slug: 'reverse-linked-list',
  title: '反转链表',
  englishTitle: 'Reverse Linked List',
  difficulty: '简单',
  tags: ['链表', '递归'],
  example: {
    input: '1 → 2 → 3 → 4 → 5',
    output: '5 → 4 → 3 → 2 → 1'
  },
  solutions: [
    {
      id: 'iterative',
      num: '01',
      tabLabel: '原地反转',
      tabSmall: 'prev',
      title: '利用 prev 原地反转',
      sub: '双指针迭代 / 原地修改 next',
      file: '方法一 / prev',
      time: 'O(n)',
      space: 'O(1)',
      idea: '先保存 next，再反转指针，prev / curr 后移。',
      speed: 900,
      legend: [{ kind: 'fwd', label: '原始 next' }, { kind: 'rev', label: '已反转' }],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'nullL', ghost: true },
          { id: 'n1', value: 1 },
          { id: 'n2', value: 2 },
          { id: 'n3', value: 3 },
          { id: 'n4', value: 4 },
          { id: 'n5', value: 5 }
        ],
        rowLabels: []
      },
      code: ITERATIVE_CODE,
      states: buildIterative()
    },
    {
      id: 'head-insertion',
      num: '02',
      tabLabel: '头插法',
      tabSmall: 'newHead',
      title: '头插法建立新链表',
      sub: '摘下头节点 / 插入新链表头部',
      file: '方法二 / newHead',
      time: 'O(n)',
      space: 'O(1)',
      idea: '不断摘下头节点，头插到新链表最前面。',
      speed: 940,
      legend: [{ kind: 'fwd', label: '原链表' }, { kind: 'built', label: '新链表' }],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'n1', value: 1 },
          { id: 'n2', value: 2 },
          { id: 'n3', value: 3 },
          { id: 'n4', value: 4 },
          { id: 'n5', value: 5 },
          { id: 'ghostB', ghost: true }
        ],
        rowLabels: [
          { text: '原链表', top: Y_TOP_1, cls: 'origin-label' },
          { text: '新链表', top: Y_BOTTOM_1, cls: 'new-label' }
        ]
      },
      code: HEAD_CODE,
      states: buildHeadInsertion()
    },
    {
      id: 'recursive',
      num: '03',
      tabLabel: '递归法',
      tabSmall: 'recursion',
      title: '递归法',
      sub: '深入递归栈 / 回溯时反转指针',
      file: '方法三 / recursion',
      time: 'O(n)',
      space: 'O(n)',
      idea: '一路递归到底，回溯时让 next 反向。',
      speed: 1000,
      legend: [{ kind: 'fwd', label: '未断开' }, { kind: 'rev', label: '已反转' }],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'n1', value: 1 },
          { id: 'n2', value: 2 },
          { id: 'n3', value: 3 },
          { id: 'n4', value: 4 },
          { id: 'n5', value: 5 }
        ],
        rowLabels: []
      },
      code: RECURSIVE_CODE,
      states: buildRecursive()
    }
  ]
};
