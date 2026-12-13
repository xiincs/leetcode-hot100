const VALUE = {
  a1: 1, a2: 4, a3: 5,
  b1: 1, b2: 3, b3: 4,
  c1: 2, c2: 6
};

const LISTS = [
  { key: 'L1', ids: ['a1', 'a2', 'a3'] },
  { key: 'L2', ids: ['b1', 'b2', 'b3'] },
  { key: 'L3', ids: ['c1', 'c2'] }
];

const TOTAL = 8;

/* ───────────────── 方法一：最小堆（优先队列） ───────────────── */

const HEAP_Y = [16, 32, 48];
const HEAP_OUT_Y = 74;
const HEAP_OUT_X = [20, 29, 38, 47, 56, 65, 74, 83];

const HEAP_POS = {
  a1: [24, HEAP_Y[0]], a2: [36, HEAP_Y[0]], a3: [48, HEAP_Y[0]],
  b1: [24, HEAP_Y[1]], b2: [36, HEAP_Y[1]], b3: [48, HEAP_Y[1]],
  c1: [24, HEAP_Y[2]], c2: [36, HEAP_Y[2]],
  d: [12, HEAP_OUT_Y]
};

function buildHeap() {
  const states = [];
  const heads = [0, 0, 0];
  const inHeap = [false, false, false];
  const output = [];

  function push(opts) {
    const pos = {};
    Object.keys(HEAP_POS).forEach(function (id) {
      pos[id] = HEAP_POS[id].slice();
    });
    output.forEach(function (id, slot) {
      pos[id] = [HEAP_OUT_X[slot], HEAP_OUT_Y];
    });

    const nodes = {};
    Object.keys(pos).forEach(function (id) {
      const outIndex = output.indexOf(id);
      let cls = 'idle';
      if (outIndex !== -1) cls = 'done';
      if (opts.active === id) cls = outIndex !== -1 ? 'done active' : 'active';
      else if (opts.ahead === id) cls = 'ahead';
      if (opts.latest === id) cls = 'done active';
      if (opts.headId === id) cls = 'done new-head';
      nodes[id] = { x: pos[id][0], y: pos[id][1], state: cls };
    });

    const edges = [];
    LISTS.forEach(function (list, li) {
      for (let i = heads[li]; i < list.ids.length - 1; i++) {
        edges.push({ from: list.ids[i], to: list.ids[i + 1], kind: 'fwd' });
      }
    });
    let prev = 'd';
    output.forEach(function (id) {
      edges.push({ from: prev, to: id, kind: 'built' });
      prev = id;
    });

    const entries = [];
    LISTS.forEach(function (list, li) {
      if (!inHeap[li]) return;
      if (heads[li] >= list.ids.length) return;
      const id = list.ids[heads[li]];
      const entry = { key: list.key, value: String(VALUE[id]) };
      if (opts.fresh === li) entry.state = 'fresh';
      entries.push(entry);
    });

    states.push({
      nodes: nodes,
      edges: edges,
      pointers: opts.pointers || [],
      frames: [],
      map: { title: '最小堆：各链表当前头节点', entries: entries },
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  function headPointer(key, cls, id) {
    return { key: key, text: 'node = ' + VALUE[id], cls: cls, node: id };
  }

  push({
    pointers: [],
    hud: { label: '最小堆', value: '（空）' },
    line: [3, 4],
    explain: '初始化：创建按节点值升序比较的优先队列 <code>pq</code>，结果链表使用哑节点 <code>dummy</code>。接下来把每条非空链表的头节点放入堆中。'
  });

  LISTS.forEach(function (list, li) {
    inHeap[li] = true;
    const id = list.ids[0];
    const texts = [
      '遍历 lists：L1 的头节点 1 非空，执行 <code>pq.offer(node)</code> 入堆。',
      'L2 的头节点 1 入堆；堆里现在有两个值为 1 的节点。',
      'L3 的头节点 2 入堆；三条链表的头节点都进入了优先队列，堆顶是 1。'
    ];
    push({
      active: id,
      fresh: li,
      pointers: [headPointer('node', 'curr', id)],
      hud: { label: '入堆', value: list.key + ' 头节点 ' + VALUE[id] },
      line: [5, 6, 7],
      explain: texts[li]
    });
  });

  while (output.length < TOTAL) {
    let li = -1;
    for (let i = 0; i < LISTS.length; i++) {
      if (!inHeap[i] || heads[i] >= LISTS[i].ids.length) continue;
      if (li === -1) li = i;
      else if (VALUE[LISTS[i].ids[heads[i]]] < VALUE[LISTS[li].ids[heads[li]]]) li = i;
    }

    const id = LISTS[li].ids[heads[li]];
    const v = VALUE[id];

    const tied = [];
    LISTS.forEach(function (list, i) {
      if (i === li) return;
      if (!inHeap[i] || heads[i] >= list.ids.length) return;
      if (VALUE[list.ids[heads[i]]] === v) tied.push(list.key);
    });

    inHeap[li] = false;
    push({
      active: id,
      pointers: [headPointer('node', 'curr', id)],
      hud: { label: '出堆', value: 'min = ' + v },
      line: [12, 13],
      explain: '堆顶最小值是 ' + v + '。' +
        (tied.length
          ? tied.join('、') + ' 的节点值也是 ' + v + '，优先队列对相等元素的出堆顺序不作保证，这里先取出 ' + LISTS[li].key + ' 的头节点。'
          : '') +
        ' 执行 <code>node = pq.poll()</code>，把它从堆中取出。'
    });

    output.push(id);
    heads[li] += 1;
    const hasNext = heads[li] < LISTS[li].ids.length;

    push({
      latest: id,
      pointers: [{ key: 'tail', text: 'tail = ' + v, cls: 'curr', node: id }],
      hud: { label: '已合并', value: output.length + ' / ' + TOTAL },
      line: [14, 15],
      explain: '<code>tail.next = node</code> 把 ' + v + ' 接到结果链表尾部，<code>tail = node</code> 后移；' +
        (hasNext
          ? '该链表还有下一个节点。'
          : '这是该链表的最后一个节点，<code>node.next == null</code>，不会再有新节点入堆。')
    });

    if (hasNext) {
      const nextId = LISTS[li].ids[heads[li]];
      inHeap[li] = true;
      push({
        ahead: nextId,
        fresh: li,
        pointers: [{ key: 'next', text: 'node.next = ' + VALUE[nextId], cls: 'next', node: nextId }],
        hud: { label: '入堆', value: LISTS[li].key + ' 头节点 ' + VALUE[nextId] },
        line: [16, 17],
        explain: '<code>node.next != null</code>，把 ' + LISTS[li].key + ' 的新头节点 ' + VALUE[nextId] + ' 放入堆中；堆里始终保持每条未耗尽链表的一个头节点。'
      });
    }
  }

  push({
    headId: output[0],
    pointers: [{ key: 'head', text: 'head = ' + VALUE[output[0]], cls: 'newhead', node: output[0] }],
    hud: { label: '完成', value: TOTAL + ' 个节点' },
    line: [20],
    explain: '优先队列为空，<code>while</code> 循环结束；返回 <code>dummy.next</code>，合并结果为 1 → 1 → 2 → 3 → 4 → 4 → 5 → 6。'
  });

  return states;
}

/* ───────────────── 方法二：分治合并 ───────────────── */

const A_Y = 22;
const B_Y = 45;
const OUT_Y = 76;
const OUT1_X = [22, 31, 40, 49, 58, 67];
const OUT2_X = [20, 29, 38, 47, 56, 65, 74, 83];

const POS_PHASE1 = {
  a1: [24, A_Y], a2: [36, A_Y], a3: [48, A_Y],
  b1: [24, B_Y], b2: [36, B_Y], b3: [48, B_Y],
  c1: [24, B_Y], c2: [36, B_Y],
  d: [13, OUT_Y]
};

const POS_PHASE2 = {
  a1: [20, A_Y], b1: [30, A_Y], b2: [40, A_Y],
  a2: [50, A_Y], b3: [60, A_Y], a3: [70, A_Y],
  c1: [24, B_Y], c2: [36, B_Y],
  d: [13, OUT_Y]
};

function buildDivide() {
  const states = [];
  const PHASE1_LEFT = ['a1', 'a2', 'a3'];
  const PHASE1_RIGHT = ['b1', 'b2', 'b3'];
  const PHASE1_RESULT = ['a1', 'b1', 'b2', 'a2', 'b3', 'a3'];
  const PHASE2_RIGHT = ['c1', 'c2'];

  function frame(key, name, sub, status) {
    return { key: key, name: name, sub: sub, status: status };
  }

  function frames(shown, s1, s2, s3) {
    return [
      frame('f1', 'f(0,2)', 'L1..L3', s1),
      frame('f2', 'f(0,1)', 'L1..L2', s2),
      frame('f3', 'f(2,2)', 'L3', s3)
    ].slice(0, shown);
  }

  function renderState(ctx, opts) {
    const pos = {};
    Object.keys(ctx.basePos).forEach(function (id) {
      pos[id] = ctx.basePos[id].slice();
    });
    ctx.merged.forEach(function (id, slot) {
      pos[id] = [ctx.outputXs[slot], OUT_Y];
    });

    const mergedSet = new Set(ctx.merged);
    const hidden = ctx.hidden || [];
    const nodes = {};
    Object.keys(pos).forEach(function (id) {
      let cls = 'idle';
      if (hidden.indexOf(id) !== -1) cls = 'is-hidden';
      if (mergedSet.has(id)) cls = 'done';
      if (opts.a === id) cls = mergedSet.has(id) ? 'done active' : 'active';
      else if (opts.b === id) cls = mergedSet.has(id) ? 'done active' : 'ahead';
      if (opts.latest === id) cls = 'done active';
      if (opts.headId === id) cls = 'done new-head';
      nodes[id] = { x: pos[id][0], y: pos[id][1], state: cls };
    });

    const edges = [];
    for (let i = ctx.li; i < ctx.leftIds.length - 1; i++) {
      edges.push({ from: ctx.leftIds[i], to: ctx.leftIds[i + 1], kind: ctx.leftKind });
    }
    for (let j = ctx.ri; j < ctx.rightIds.length - 1; j++) {
      edges.push({ from: ctx.rightIds[j], to: ctx.rightIds[j + 1], kind: ctx.rightKind });
    }
    let prev = 'd';
    ctx.merged.forEach(function (id) {
      edges.push({ from: prev, to: id, kind: 'built' });
      prev = id;
    });

    const pointers = [];
    if (opts.tail !== false) {
      const tailId = ctx.merged.length ? ctx.merged[ctx.merged.length - 1] : 'd';
      pointers.push({
        key: 'tail',
        text: 'tail = ' + (ctx.merged.length ? VALUE[tailId] : 'dummy'),
        cls: 'curr',
        node: tailId
      });
    }
    if (opts.aVisible) {
      pointers.push({
        key: 'a',
        text: 'a = ' + (opts.a == null ? 'null' : VALUE[opts.a]),
        cls: 'left',
        node: opts.a == null ? null : opts.a,
        unboundX: ctx.leftNullX,
        yPct: A_Y
      });
    }
    if (opts.bVisible) {
      pointers.push({
        key: 'b',
        text: 'b = ' + (opts.b == null ? 'null' : VALUE[opts.b]),
        cls: 'right',
        node: opts.b == null ? null : opts.b,
        unboundX: ctx.rightNullX,
        yPct: B_Y
      });
    }
    if (opts.pointers) {
      opts.pointers.forEach(function (p) { pointers.push(p); });
    }

    states.push({
      nodes: nodes,
      edges: edges,
      pointers: pointers,
      frames: opts.frames,
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  function runMerge(ctx, options) {
    let li = 0;
    let ri = 0;
    const total = ctx.leftIds.length + ctx.rightIds.length;
    let first = true;

    function render(opts) {
      ctx.li = li;
      ctx.ri = ri;
      renderState(ctx, Object.assign({
        frames: options.frames
      }, opts));
    }

    while (li < ctx.leftIds.length && ri < ctx.rightIds.length) {
      const aid = ctx.leftIds[li];
      const bid = ctx.rightIds[ri];
      const av = VALUE[aid];
      const bv = VALUE[bid];
      const takeLeft = av <= bv;

      render({
        a: aid,
        b: bid,
        aVisible: true,
        bVisible: true,
        hud: { label: options.label + ' · 比较', value: av + ' 与 ' + bv },
        line: first ? [16, 22, 23] : [22, 23],
        explain: (first ? options.intro : '') +
          '比较 a = ' + av + ' 与 b = ' + bv + '：' +
          av + (takeLeft ? ' ≤ ' : ' > ') + bv +
          (takeLeft ? ' 成立，走 if，先接 a。' : ' 不成立，走 else，先接 b。')
      });
      first = false;

      ctx.merged.push(takeLeft ? aid : bid);
      if (takeLeft) li += 1;
      else ri += 1;

      render({
        a: takeLeft ? (li < ctx.leftIds.length ? ctx.leftIds[li] : null) : aid,
        b: takeLeft ? bid : (ri < ctx.rightIds.length ? ctx.rightIds[ri] : null),
        aVisible: true,
        bVisible: true,
        latest: takeLeft ? aid : bid,
        hud: { label: options.label + ' · 合并', value: ctx.merged.length + ' / ' + total },
        line: takeLeft ? [24, 25, 30] : [27, 28, 30],
        explain: takeLeft
          ? '<code>tail.next = a</code> 把 ' + av + ' 接到结果尾部；<code>a = a.next</code> 后移，<code>tail</code> 也后移到 ' + av + '。'
          : '<code>tail.next = b</code> 把 ' + bv + ' 接到结果尾部；<code>b = b.next</code> 后移，<code>tail</code> 也后移到 ' + bv + '。'
      });
    }

    const rest = [];
    while (li < ctx.leftIds.length) rest.push(ctx.leftIds[li++]);
    while (ri < ctx.rightIds.length) rest.push(ctx.rightIds[ri++]);
    rest.forEach(function (id) { ctx.merged.push(id); });

    render({
      a: null,
      b: null,
      aVisible: false,
      bVisible: false,
      latest: rest[rest.length - 1],
      hud: { label: options.label + ' · 补尾', value: total + ' / ' + total },
      line: [32],
      explain: '一侧已经为空，<code>tail.next</code> 把剩余的节点 ' +
        rest.map(function (id) { return VALUE[id]; }).join('、') +
        ' 整体接上；这一段合并完成。'
    });
  }

  const ctx1 = {
    basePos: POS_PHASE1,
    hidden: ['c1', 'c2'],
    leftIds: PHASE1_LEFT,
    rightIds: PHASE1_RIGHT,
    leftKind: 'fwd',
    rightKind: 'fwd',
    li: 0,
    ri: 0,
    merged: [],
    outputXs: OUT1_X,
    leftNullX: 56,
    rightNullX: 56
  };

  renderState(ctx1, {
    aVisible: false,
    bVisible: false,
    tail: false,
    frames: frames(2, 'waiting', 'active', 'waiting'),
    hud: { label: '分治', value: '合并 L1 与 L2' },
    line: [6, 9, 13, 14],
    explain: '<code>mergeRange(0,2)</code> 取 <code>mid = 1</code>，把链表数组分成左半 [L1,L2] 与右半 [L3]；右半先挂起，先递归合并左半的两个链表。'
  });

  runMerge(ctx1, {
    label: '左半',
    intro: '进入 <code>merge(L1, L2)</code>：',
    frames: frames(2, 'waiting', 'active', 'waiting')
  });

  renderState(ctx1, {
    aVisible: false,
    bVisible: false,
    tail: false,
    pointers: [{
      key: 'ret',
      text: '返回 ' + VALUE[ctx1.merged[0]],
      cls: 'newhead',
      node: ctx1.merged[0]
    }],
    frames: frames(2, 'waiting', 'returned', 'waiting'),
    hud: { label: '左半完成', value: '1 → 1 → 3 → 4 → 4 → 5' },
    line: [16],
    explain: '<code>mergeRange(0,1)</code> 返回合并后的链表 1 → 1 → 3 → 4 → 4 → 5；接下来处理右半 [L3]。'
  });

  const ctx2 = {
    basePos: POS_PHASE2,
    hidden: [],
    leftIds: PHASE1_RESULT,
    rightIds: PHASE2_RIGHT,
    leftKind: 'built',
    rightKind: 'fwd',
    li: 0,
    ri: 0,
    merged: [],
    outputXs: OUT2_X,
    leftNullX: 82,
    rightNullX: 48
  };

  renderState(ctx2, {
    aVisible: false,
    bVisible: false,
    tail: false,
    frames: frames(3, 'waiting', 'returned', 'base'),
    hud: { label: '右半是单条链表', value: '直接返回 L3' },
    line: [10, 11, 15],
    explain: '<code>mergeRange(2,2)</code> 命中 <code>left == right</code>，直接返回 <code>lists[2]</code>，即 L3（2 → 6），不需要再拆分。'
  });

  runMerge(ctx2, {
    label: '最终合并',
    intro: '<code>mergeRange(0,2)</code> 拿到左半结果与 L3，进入 <code>merge(a, b)</code>：',
    frames: frames(3, 'active', 'returned', 'returned')
  });

  renderState(ctx2, {
    aVisible: false,
    bVisible: false,
    tail: false,
    headId: ctx2.merged[0],
    pointers: [{
      key: 'head',
      text: 'head = ' + VALUE[ctx2.merged[0]],
      cls: 'newhead',
      node: ctx2.merged[0]
    }],
    frames: frames(3, 'returned', 'returned', 'returned'),
    hud: { label: '完成', value: '8 个节点' },
    line: [33, 6],
    explain: '所有递归返回，<code>merge</code> 返回 <code>dummy.next</code>，即节点 1；最终链表为 1 → 1 → 2 → 3 → 4 → 4 → 5 → 6。'
  });

  return states;
}

/* ───────────────── Java 代码 ───────────────── */

const CODE_HEAP = [
  'class Solution {',
  '    public ListNode mergeKLists(ListNode[] lists) {',
  '        PriorityQueue<ListNode> pq = new PriorityQueue<>(',
  '            (a, b) -> a.val - b.val);',
  '        for (ListNode node : lists) {',
  '            if (node != null) {',
  '                pq.offer(node);',
  '            }',
  '        }',
  '        ListNode dummy = new ListNode(0);',
  '        ListNode tail = dummy;',
  '        while (!pq.isEmpty()) {',
  '            ListNode node = pq.poll();',
  '            tail.next = node;',
  '            tail = node;',
  '            if (node.next != null) {',
  '                pq.offer(node.next);',
  '            }',
  '        }',
  '        return dummy.next;',
  '    }',
  '}'
];

const CODE_DIVIDE = [
  'class Solution {',
  '    public ListNode mergeKLists(ListNode[] lists) {',
  '        if (lists.length == 0) {',
  '            return null;',
  '        }',
  '        return mergeRange(lists, 0, lists.length - 1);',
  '    }',
  '',
  '    private ListNode mergeRange(ListNode[] lists, int left, int right) {',
  '        if (left == right) {',
  '            return lists[left];',
  '        }',
  '        int mid = (left + right) / 2;',
  '        ListNode a = mergeRange(lists, left, mid);',
  '        ListNode b = mergeRange(lists, mid + 1, right);',
  '        return merge(a, b);',
  '    }',
  '',
  '    private ListNode merge(ListNode a, ListNode b) {',
  '        ListNode dummy = new ListNode(0);',
  '        ListNode tail = dummy;',
  '        while (a != null && b != null) {',
  '            if (a.val <= b.val) {',
  '                tail.next = a;',
  '                a = a.next;',
  '            } else {',
  '                tail.next = b;',
  '                b = b.next;',
  '            }',
  '            tail = tail.next;',
  '        }',
  '        tail.next = (a != null) ? a : b;',
  '        return dummy.next;',
  '    }',
  '}'
];

export default {
  id: 23,
  slug: 'merge-k-sorted-lists',
  title: '合并 K 个升序链表',
  englishTitle: 'Merge k Sorted Lists',
  difficulty: '困难',
  tags: ['链表', '分治', '堆（优先队列）', '归并排序'],
  example: {
    input: 'lists = [[1,4,5],[1,3,4],[2,6]]',
    output: '1 → 1 → 2 → 3 → 4 → 4 → 5 → 6'
  },
  solutions: [
    {
      id: 'min-heap',
      num: '01',
      tabLabel: '最小堆',
      tabSmall: 'PriorityQueue',
      title: '最小堆维护各链表头节点',
      sub: '每次取出堆顶最小值 / 再把它的 next 入堆',
      file: '方法一 / heap',
      time: 'O(N log k)',
      space: 'O(k)',
      idea: '把每条链表的当前头节点放入最小堆，每次取出最小值接到结果尾部，再把该节点的 next 入堆；堆里始终最多有 k 个节点。',
      speed: 980,
      legend: [
        { kind: 'fwd', label: '链表 next' },
        { kind: 'built', label: '合并结果' }
      ],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'a1', value: 1 },
          { id: 'a2', value: 4 },
          { id: 'a3', value: 5 },
          { id: 'b1', value: 1 },
          { id: 'b2', value: 3 },
          { id: 'b3', value: 4 },
          { id: 'c1', value: 2 },
          { id: 'c2', value: 6 },
          { id: 'd', ghost: true, label: 'D' }
        ],
        rowLabels: [
          { text: 'L1', top: HEAP_Y[0], cls: 'origin-label' },
          { text: 'L2', top: HEAP_Y[1], cls: 'origin-label' },
          { text: 'L3', top: HEAP_Y[2], cls: 'origin-label' },
          { text: '合并结果', top: HEAP_OUT_Y, cls: 'new-label' }
        ]
      },
      code: CODE_HEAP,
      states: buildHeap()
    },
    {
      id: 'divide-conquer',
      num: '02',
      tabLabel: '分治合并',
      tabSmall: 'O(N log k)',
      title: '分治两两合并',
      sub: '递归切分链表数组 / 回溯时合并有序链表',
      file: '方法二 / divide',
      time: 'O(N log k)',
      space: 'O(log k)',
      idea: '把 k 条链表分成两半，分别递归合并，再把两个有序结果合并；每层合并的节点总数为 N，共 log k 层。',
      speed: 960,
      legend: [
        { kind: 'fwd', label: '原始 next' },
        { kind: 'built', label: '归并重连' }
      ],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'a1', value: 1 },
          { id: 'a2', value: 4 },
          { id: 'a3', value: 5 },
          { id: 'b1', value: 1 },
          { id: 'b2', value: 3 },
          { id: 'b3', value: 4 },
          { id: 'c1', value: 2 },
          { id: 'c2', value: 6 },
          { id: 'd', ghost: true, label: 'D' }
        ],
        rowLabels: [
          { text: '有序段 A', top: A_Y, cls: 'origin-label' },
          { text: '有序段 B', top: B_Y, cls: 'origin-label' },
          { text: '合并结果', top: OUT_Y, cls: 'new-label' }
        ]
      },
      code: CODE_DIVIDE,
      states: buildDivide()
    }
  ]
};
