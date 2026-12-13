const VALUES = [4, 2, 1, 3];
const IDS = VALUES.map(function (_, i) { return 'n' + (i + 1); });
const TOTAL = VALUES.length;

const TOP_Y = 26;
const MID_Y = 47;
const OUT_Y = 76;

const BOT_TOP_Y = 25;
const BOT_MID_Y = 48;
const BOT_OUT_Y = 77;

function makeNodes(posSpec, classes, hidden) {
  const nodes = {};
  for (let i = 0; i < TOTAL; i++) {
    const p = posSpec[i];
    let cls = classes && classes[i] != null ? classes[i] : 'idle';
    if (hidden && hidden.indexOf(i) !== -1) cls = 'is-hidden';
    nodes[IDS[i]] = { x: p[0], y: p[1], state: cls };
  }
  return nodes;
}

function makeEdges(pairs) {
  return pairs.map(function (pair) {
    return { from: IDS[pair[0]], to: IDS[pair[1]], kind: pair[2] || 'fwd' };
  });
}

function makePointer(key, text, cls, index, unboundX, yPct) {
  if (index == null) {
    return { key: key, text: text, cls: cls, node: null, unboundX: unboundX, yPct: yPct };
  }
  return { key: key, text: text, cls: cls, node: IDS[index] };
}

/* ───────────────── 方法一：自顶向下归并（递归） ───────────────── */

function buildTopDown() {
  const states = [];

  function frames(shown, s1, s2, s3) {
    return [
      { key: 'f1', name: 'f1', sub: '4,2,1,3', status: s1 },
      { key: 'f2', name: 'f2', sub: '4,2', status: s2 },
      { key: 'f3', name: 'f3', sub: '1,3', status: s3 }
    ].slice(0, shown);
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.pos, opts.cls, opts.hidden),
      edges: makeEdges(opts.edges || []),
      pointers: opts.pointers || [],
      frames: opts.frames,
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  /* 初始：整条链表 */
  push({
    pos: [[30, TOP_Y], [42, TOP_Y], [54, TOP_Y], [66, TOP_Y]],
    cls: {},
    edges: [[0, 1], [1, 2], [2, 3]],
    pointers: [makePointer('head', 'head = 4', 'head', 0)],
    frames: frames(1, 'active', 'waiting', 'waiting'),
    hud: { label: '递归深度', value: '1 / 3' },
    line: [3],
    explain: '初始化：<code>head</code> 指向节点 4。长度大于 1，不能直接返回，需要先找到中点把链表切成两半。'
  });

  /* 找中点 */
  push({
    pos: [[30, TOP_Y], [42, TOP_Y], [54, TOP_Y], [66, TOP_Y]],
    cls: { 1: 'active', 3: 'ahead' },
    edges: [[0, 1], [1, 2], [2, 3]],
    pointers: [
      makePointer('slow', 'slow = 2', 'slow', 1),
      makePointer('fast', 'fast = 3', 'fast', 3)
    ],
    frames: frames(1, 'active', 'waiting', 'waiting'),
    hud: { label: '快慢指针', value: 'slow = 2' },
    line: [6, 7, 8, 9, 10],
    explain: '<code>slow</code> 每轮走一步，<code>fast</code> 每轮走两步。fast 到达尾节点 3 时，slow 停在 2，它就是左半段的尾节点。'
  });

  /* 切分整条链表，递归左半 */
  push({
    pos: [[30, TOP_Y], [42, TOP_Y], [30, MID_Y], [42, MID_Y]],
    cls: {},
    edges: [[0, 1, 'fwd'], [2, 3, 'fwd']],
    pointers: [
      makePointer('head', 'head = 4', 'head', 0),
      makePointer('mid', 'mid = 1', 'curr', 2)
    ],
    frames: frames(2, 'waiting', 'active', 'waiting'),
    hud: { label: '递归深度', value: '2 / 3' },
    line: [12, 13, 14],
    explain: '<code>mid = slow.next</code> 指向 1，执行 <code>slow.next = null</code> 把链表切成 [4,2] 与 [1,3]；先递归排序左半 [4,2]。'
  });

  /* 左半找中点 */
  push({
    pos: [[30, TOP_Y], [42, TOP_Y], [30, MID_Y], [42, MID_Y]],
    cls: { 0: 'active', 1: 'ahead' },
    hidden: [2, 3],
    edges: [[0, 1, 'fwd']],
    pointers: [
      makePointer('slow', 'slow = 4', 'slow', 0),
      makePointer('fast', 'fast = 2', 'fast', 1)
    ],
    frames: frames(2, 'waiting', 'active', 'waiting'),
    hud: { label: '递归深度', value: '2 / 3' },
    line: [6, 7, 8, 9, 10],
    explain: '进入 <code>sortList([4,2])</code>：fast 一开始就在尾节点 2，循环不执行，slow 停在 4，<code>mid = 2</code>。'
  });

  /* 左半切成两个单节点 */
  push({
    pos: [[30, TOP_Y], [30, MID_Y], [30, MID_Y], [42, MID_Y]],
    cls: {},
    hidden: [2, 3],
    edges: [],
    pointers: [
      makePointer('left', 'left = 4', 'left', 0),
      makePointer('right', 'right = 2', 'right', 1)
    ],
    frames: frames(2, 'waiting', 'active', 'waiting'),
    hud: { label: '递归边界', value: '两个单节点' },
    line: [13, 14, 15],
    explain: '切断 4 → 2，得到两个单节点链表；<code>sortList(4)</code> 与 <code>sortList(2)</code> 都命中边界，直接返回自身，开始合并。'
  });

  /* 合并 4 与 2：比较 */
  push({
    pos: [[30, TOP_Y], [30, MID_Y], [30, MID_Y], [42, MID_Y]],
    cls: { 0: 'active', 1: 'ahead' },
    hidden: [2, 3],
    edges: [],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = 2', 'right', 1),
      makePointer('tail', 'tail = dummy', 'curr', null, 30, OUT_Y)
    ],
    frames: frames(2, 'waiting', 'active', 'waiting'),
    hud: { label: '合并 [4] + [2]', value: '比较 4 与 2' },
    line: [22, 23],
    explain: '进入 <code>merge(4, 2)</code>：a = 4，b = 2，比较两个头节点的值。4 ≤ 2 不成立，走 else 分支，先接 b。'
  });

  /* 取 2 */
  push({
    pos: [[30, TOP_Y], [30, OUT_Y], [30, MID_Y], [42, MID_Y]],
    cls: { 0: 'active', 1: 'done' },
    hidden: [2, 3],
    edges: [],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = null', 'right', null, 30, MID_Y),
      makePointer('tail', 'tail = 2', 'curr', 1)
    ],
    frames: frames(2, 'waiting', 'active', 'waiting'),
    hud: { label: '已合并', value: '1 / 2' },
    line: [27, 28, 30],
    explain: '<code>tail.next = b</code> 把 2 接到结果链表；<code>b = b.next</code> 变为 null；每次挂接后 <code>tail</code> 都要后移到新尾部。'
  });

  /* 补上 4 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [30, MID_Y], [42, MID_Y]],
    cls: { 0: 'done', 1: 'done' },
    hidden: [2, 3],
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = null', 'left', null, 30, TOP_Y),
      makePointer('b', 'b = null', 'right', null, 30, MID_Y),
      makePointer('tail', 'tail = 4', 'curr', 0)
    ],
    frames: frames(2, 'waiting', 'active', 'waiting'),
    hud: { label: '已合并', value: '2 / 2' },
    line: [32],
    explain: 'b 已空，<code>tail.next = a</code> 把剩余节点 4 整体接上；左半排好为 2 → 4。'
  });

  /* 左半返回 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [30, MID_Y], [42, MID_Y]],
    cls: { 0: 'done', 1: 'done' },
    hidden: [2, 3],
    edges: [[1, 0, 'built']],
    pointers: [makePointer('ret', '返回 2', 'newhead', 1)],
    frames: frames(2, 'waiting', 'returned', 'waiting'),
    hud: { label: '左半完成', value: '2 → 4' },
    line: [16],
    explain: '<code>sortList([4,2])</code> 返回合并后的头节点 2；回到 f1，接下来递归排序右半 [1,3]。'
  });

  /* 递归右半 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [58, TOP_Y], [70, TOP_Y]],
    cls: { 0: 'done', 1: 'done' },
    edges: [[1, 0, 'built'], [2, 3, 'fwd']],
    pointers: [makePointer('mid', 'mid = 1', 'head', 2)],
    frames: frames(3, 'waiting', 'returned', 'active'),
    hud: { label: '递归深度', value: '3 / 3' },
    line: [15],
    explain: '左半已完成，f1 继续执行 <code>sortList(mid)</code>，即排序右半 [1,3]；f3 入栈。'
  });

  /* 右半找中点 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [58, TOP_Y], [70, TOP_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'active', 3: 'ahead' },
    edges: [[1, 0, 'built'], [2, 3, 'fwd']],
    pointers: [
      makePointer('slow', 'slow = 1', 'slow', 2),
      makePointer('fast', 'fast = 3', 'fast', 3)
    ],
    frames: frames(3, 'waiting', 'returned', 'active'),
    hud: { label: '快慢指针', value: 'slow = 1' },
    line: [6, 7, 8, 9, 10],
    explain: '进入 <code>sortList([1,3])</code>：fast 一开始就在尾节点 3，循环不执行，slow 停在 1，<code>mid = 3</code>。'
  });

  /* 右半切成两个单节点 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [58, TOP_Y], [58, MID_Y]],
    cls: { 0: 'done', 1: 'done' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('left', 'left = 1', 'left', 2),
      makePointer('right', 'right = 3', 'right', 3)
    ],
    frames: frames(3, 'waiting', 'returned', 'active'),
    hud: { label: '递归边界', value: '两个单节点' },
    line: [13, 14, 15],
    explain: '切断 1 → 3，得到两个单节点链表；两个递归调用都直接返回自身，开始合并。'
  });

  /* 合并 1 与 3：比较 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [58, TOP_Y], [58, MID_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'active', 3: 'ahead' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = 1', 'left', 2),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = dummy', 'curr', null, 58, OUT_Y)
    ],
    frames: frames(3, 'waiting', 'returned', 'active'),
    hud: { label: '合并 [1] + [3]', value: '比较 1 与 3' },
    line: [22, 23],
    explain: '进入 <code>merge(1, 3)</code>：a = 1，b = 3；1 ≤ 3 成立，走 if 分支，先接 a。'
  });

  /* 取 1 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [58, OUT_Y], [58, MID_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done', 3: 'ahead' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = null', 'left', null, 58, TOP_Y),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 1', 'curr', 2)
    ],
    frames: frames(3, 'waiting', 'returned', 'active'),
    hud: { label: '已合并', value: '1 / 2' },
    line: [24, 25, 30],
    explain: '<code>tail.next = a</code> 把 1 接到结果链表；<code>a = a.next</code> 变为 null；tail 后移到 1。'
  });

  /* 补上 3 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [58, OUT_Y], [70, OUT_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' },
    edges: [[1, 0, 'built'], [2, 3, 'built']],
    pointers: [
      makePointer('b', 'b = null', 'right', null, 58, MID_Y),
      makePointer('tail', 'tail = 3', 'curr', 3)
    ],
    frames: frames(3, 'waiting', 'returned', 'active'),
    hud: { label: '已合并', value: '2 / 2' },
    line: [32],
    explain: 'a 已空，<code>tail.next = b</code> 把剩余节点 3 接上；右半排好为 1 → 3。'
  });

  /* 右半返回，两半都有序 */
  push({
    pos: [[42, OUT_Y], [30, OUT_Y], [58, OUT_Y], [70, OUT_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' },
    edges: [[1, 0, 'built'], [2, 3, 'built']],
    pointers: [makePointer('ret', '返回 1', 'newhead', 2)],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '两半有序', value: '2→4 | 1→3' },
    line: [16],
    explain: '右半返回 1 → 3。两个递归调用都完成，f1 拿到两个有序链表 2 → 4 与 1 → 3，执行最终合并。'
  });

  /* 最终合并：布局 */
  push({
    pos: [[42, TOP_Y], [30, TOP_Y], [30, MID_Y], [42, MID_Y]],
    cls: { 0: 'idle', 1: 'active', 2: 'ahead', 3: 'idle' },
    edges: [[1, 0, 'built'], [2, 3, 'built']],
    pointers: [
      makePointer('a', 'a = 2', 'left', 1),
      makePointer('b', 'b = 1', 'right', 2),
      makePointer('tail', 'tail = dummy', 'curr', null, 22, OUT_Y)
    ],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '最终合并', value: 'a = 2，b = 1' },
    line: [16, 22],
    explain: '最终合并：左段 2 → 4，右段 1 → 3；a 指向 2，b 指向 1，比较后把较小的节点挂到结果尾部。'
  });

  /* 比较 2 与 1 */
  push({
    pos: [[42, TOP_Y], [30, TOP_Y], [30, MID_Y], [42, MID_Y]],
    cls: { 0: 'idle', 1: 'active', 2: 'ahead', 3: 'idle' },
    edges: [[1, 0, 'built'], [2, 3, 'built']],
    pointers: [
      makePointer('a', 'a = 2', 'left', 1),
      makePointer('b', 'b = 1', 'right', 2),
      makePointer('tail', 'tail = dummy', 'curr', null, 22, OUT_Y)
    ],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '比较', value: '2 与 1' },
    line: [22, 23],
    explain: '比较 2 与 1：2 ≤ 1 不成立，走 else，先接右段的 1。'
  });

  /* 取 1 */
  push({
    pos: [[42, TOP_Y], [30, TOP_Y], [24, OUT_Y], [42, MID_Y]],
    cls: { 0: 'idle', 1: 'active', 2: 'done', 3: 'ahead' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = 2', 'left', 1),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 1', 'curr', 2)
    ],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '已合并', value: '1 / 4' },
    line: [27, 28, 30],
    explain: '<code>tail.next = b</code> 把 1 接到 dummy 后面；<code>b = b.next</code> 指向 3；tail 后移到 1。'
  });

  /* 比较 2 与 3 */
  push({
    pos: [[42, TOP_Y], [30, TOP_Y], [24, OUT_Y], [42, MID_Y]],
    cls: { 0: 'idle', 1: 'active', 2: 'done', 3: 'ahead' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = 2', 'left', 1),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 1', 'curr', 2)
    ],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '比较', value: '2 与 3' },
    line: [22, 23],
    explain: '比较 2 与 3：2 ≤ 3 成立，走 if，接左段的 2。'
  });

  /* 取 2 */
  push({
    pos: [[42, TOP_Y], [38, OUT_Y], [24, OUT_Y], [42, MID_Y]],
    cls: { 0: 'active', 1: 'done', 2: 'done', 3: 'ahead' },
    edges: [[2, 1, 'built']],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 2', 'curr', 1)
    ],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '已合并', value: '2 / 4' },
    line: [24, 25, 30],
    explain: '<code>tail.next = a</code> 把 2 接到 1 后面；<code>a = a.next</code> 指向 4；tail 后移到 2。'
  });

  /* 比较 4 与 3 */
  push({
    pos: [[42, TOP_Y], [38, OUT_Y], [24, OUT_Y], [42, MID_Y]],
    cls: { 0: 'active', 1: 'done', 2: 'done', 3: 'ahead' },
    edges: [[2, 1, 'built']],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 2', 'curr', 1)
    ],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '比较', value: '4 与 3' },
    line: [22, 23],
    explain: '比较 4 与 3：4 ≤ 3 不成立，走 else，接右段的 3。'
  });

  /* 取 3 */
  push({
    pos: [[42, TOP_Y], [38, OUT_Y], [24, OUT_Y], [52, OUT_Y]],
    cls: { 0: 'active', 1: 'done', 2: 'done', 3: 'done' },
    edges: [[2, 1, 'built'], [1, 3, 'built']],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = null', 'right', null, 30, MID_Y),
      makePointer('tail', 'tail = 3', 'curr', 3)
    ],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '已合并', value: '3 / 4' },
    line: [27, 28, 30],
    explain: '<code>tail.next = b</code> 把 3 接到 2 后面；<code>b = null</code>，while 循环结束。'
  });

  /* 补上 4 */
  push({
    pos: [[66, OUT_Y], [38, OUT_Y], [24, OUT_Y], [52, OUT_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' },
    edges: [[2, 1, 'built'], [1, 3, 'built'], [3, 0, 'built']],
    pointers: [makePointer('tail', 'tail = 4', 'curr', 0)],
    frames: frames(3, 'active', 'returned', 'returned'),
    hud: { label: '已合并', value: '4 / 4' },
    line: [32],
    explain: 'b 已空，<code>tail.next = a</code> 把最后的 4 接上；最终链表为 1 → 2 → 3 → 4。'
  });

  /* 完成 */
  push({
    pos: [[66, OUT_Y], [38, OUT_Y], [24, OUT_Y], [52, OUT_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done new-head', 3: 'done' },
    edges: [[2, 1, 'built'], [1, 3, 'built'], [3, 0, 'built']],
    pointers: [makePointer('head', 'head = 1', 'newhead', 2)],
    frames: frames(3, 'returned', 'returned', 'returned'),
    hud: { label: '完成', value: '1 → 2 → 3 → 4' },
    line: [33],
    explain: '所有递归返回，<code>merge</code> 返回 <code>dummy.next</code>，即节点 1；链表升序排列完成。'
  });

  return states;
}

/* ───────────────── 方法二：自底向上归并（O(1) 空间） ───────────────── */

function buildBottomUp() {
  const states = [];

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.pos, opts.cls, opts.hidden),
      edges: makeEdges(opts.edges || []),
      pointers: opts.pointers || [],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  /* 初始链表 */
  push({
    pos: [[30, BOT_TOP_Y], [42, BOT_TOP_Y], [54, BOT_TOP_Y], [66, BOT_TOP_Y]],
    cls: {},
    edges: [[0, 1], [1, 2], [2, 3]],
    pointers: [makePointer('head', 'head = 4', 'head', 0)],
    hud: { label: '初始链表', value: '4 → 2 → 1 → 3' },
    line: [3],
    explain: '初始化：<code>head</code> 指向节点 4。自底向上归并不递归，先统计链表长度，再用倍增的 step 逐轮合并相邻两段。'
  });

  /* 统计长度 */
  push({
    pos: [[30, BOT_TOP_Y], [42, BOT_TOP_Y], [54, BOT_TOP_Y], [66, BOT_TOP_Y]],
    cls: { 3: 'active' },
    edges: [[0, 1], [1, 2], [2, 3]],
    pointers: [makePointer('p', 'p = 3', 'curr', 3)],
    hud: { label: '统计长度', value: 'n = 4' },
    line: [4, 5],
    explain: '指针 p 从头到尾遍历一遍，得到节点数 n = 4；step 依次取 1、2、4…，直到不小于 n。'
  });

  /* 第 1 轮 · 第 1 对 */
  push({
    pos: [[30, BOT_TOP_Y], [30, BOT_MID_Y], [58, BOT_MID_Y], [70, BOT_MID_Y]],
    cls: {},
    hidden: [2, 3],
    edges: [],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = 2', 'right', 1),
      makePointer('tail', 'tail = dummy', 'curr', null, 22, BOT_OUT_Y)
    ],
    hud: { label: '第 1 轮 · step = 1', value: '第 1 / 2 对' },
    line: [8, 9, 10, 11, 12],
    explain: 'step = 1：从 cur 开始切出左段 [4]，再切 1 个节点得到右段 [2]，cur 指向 1。两段都只有一个节点，已经有序。'
  });

  /* 比较 4 与 2 */
  push({
    pos: [[30, BOT_TOP_Y], [30, BOT_MID_Y], [58, BOT_MID_Y], [70, BOT_MID_Y]],
    cls: { 0: 'active', 1: 'ahead' },
    hidden: [2, 3],
    edges: [],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = 2', 'right', 1),
      makePointer('tail', 'tail = dummy', 'curr', null, 22, BOT_OUT_Y)
    ],
    hud: { label: '比较', value: '4 与 2' },
    line: [28, 29],
    explain: '比较 a = 4 与 b = 2：4 ≤ 2 不成立，走 else 分支，先接右段的 2。'
  });

  /* 取 2 */
  push({
    pos: [[30, BOT_TOP_Y], [22, BOT_OUT_Y], [58, BOT_MID_Y], [70, BOT_MID_Y]],
    cls: { 0: 'active', 1: 'done' },
    hidden: [2, 3],
    edges: [],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = null', 'right', null, 30, BOT_MID_Y),
      makePointer('tail', 'tail = 2', 'curr', 1)
    ],
    hud: { label: '已合并', value: '1 / 2' },
    line: [30, 31],
    explain: '<code>tail.next = b</code> 把 2 接到 dummy 后面；<code>b = b.next</code> 变为 null；tail 后移到 2。'
  });

  /* 补上 4 */
  push({
    pos: [[34, BOT_OUT_Y], [22, BOT_OUT_Y], [58, BOT_MID_Y], [70, BOT_MID_Y]],
    cls: { 0: 'done', 1: 'done' },
    hidden: [2, 3],
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = null', 'left', null, 30, BOT_TOP_Y),
      makePointer('b', 'b = null', 'right', null, 30, BOT_MID_Y),
      makePointer('tail', 'tail = 4', 'curr', 0)
    ],
    hud: { label: '第 1 对完成', value: '2 → 4' },
    line: [33, 35],
    explain: 'b 已空，<code>tail.next = a</code> 把剩余的 4 整体接上；这一对合并为 2 → 4，merge 返回尾部 4 作为新的 prev。'
  });

  /* 第 1 轮 · 第 2 对 */
  push({
    pos: [[34, BOT_OUT_Y], [22, BOT_OUT_Y], [58, BOT_TOP_Y], [58, BOT_MID_Y]],
    cls: { 0: 'done', 1: 'done' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = 1', 'left', 2),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 4', 'curr', 0)
    ],
    hud: { label: '第 1 轮 · step = 1', value: '第 2 / 2 对' },
    line: [9, 10, 11, 12],
    explain: 'cur 指向 1：切出左段 [1] 和右段 [3]。上一对的尾节点 4 就是本次合并的 prev，结果会直接接在 4 后面。'
  });

  /* 比较 1 与 3 */
  push({
    pos: [[34, BOT_OUT_Y], [22, BOT_OUT_Y], [58, BOT_TOP_Y], [58, BOT_MID_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'active', 3: 'ahead' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = 1', 'left', 2),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 4', 'curr', 0)
    ],
    hud: { label: '比较', value: '1 与 3' },
    line: [28, 29],
    explain: '比较 a = 1 与 b = 3：1 ≤ 3 成立，走 if 分支，先接左段的 1。'
  });

  /* 取 1 */
  push({
    pos: [[34, BOT_OUT_Y], [22, BOT_OUT_Y], [58, BOT_OUT_Y], [58, BOT_MID_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done', 3: 'ahead' },
    edges: [[1, 0, 'built'], [0, 2, 'built']],
    pointers: [
      makePointer('a', 'a = null', 'left', null, 58, BOT_TOP_Y),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 1', 'curr', 2)
    ],
    hud: { label: '已合并', value: '1 / 2' },
    line: [29, 31],
    explain: '<code>tail.next = a</code> 把 1 接在上一对尾部 4 的后面；<code>a = a.next</code> 变为 null；tail 后移到 1。'
  });

  /* 补上 3 */
  push({
    pos: [[34, BOT_OUT_Y], [22, BOT_OUT_Y], [58, BOT_OUT_Y], [70, BOT_OUT_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' },
    edges: [[1, 0, 'built'], [0, 2, 'built'], [2, 3, 'built']],
    pointers: [
      makePointer('a', 'a = null', 'left', null, 58, BOT_TOP_Y),
      makePointer('b', 'b = null', 'right', null, 58, BOT_MID_Y),
      makePointer('tail', 'tail = 3', 'curr', 3)
    ],
    hud: { label: '第 1 轮完成', value: '2 → 4 → 1 → 3' },
    line: [13, 33],
    explain: 'a 已空，<code>tail.next = b</code> 接上 3；step = 1 结束，链表为 2 → 4 → 1 → 3，两段各长 2。'
  });

  /* 第 1 轮结束，回到总览 */
  push({
    pos: [[30, BOT_TOP_Y], [42, BOT_TOP_Y], [54, BOT_TOP_Y], [66, BOT_TOP_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' },
    edges: [[1, 0, 'built'], [0, 2, 'built'], [2, 3, 'built']],
    pointers: [makePointer('head', 'head = 2', 'head', 1)],
    hud: { label: '第 1 轮完成', value: 'step 翻倍为 2' },
    line: [14, 15],
    explain: '第 1 轮把 4 个节点两两合并成两段有序段 2 → 4 与 1 → 3；外层循环把 step 翻倍为 2，继续合并。'
  });

  /* 第 2 轮 · 唯一一对 */
  push({
    pos: [[30, BOT_TOP_Y], [42, BOT_TOP_Y], [30, BOT_MID_Y], [42, BOT_MID_Y]],
    cls: {},
    edges: [[1, 0, 'built'], [2, 3, 'built']],
    pointers: [
      makePointer('a', 'a = 2', 'left', 1),
      makePointer('b', 'b = 1', 'right', 2),
      makePointer('tail', 'tail = dummy', 'curr', null, 20, BOT_OUT_Y)
    ],
    hud: { label: '第 2 轮 · step = 2', value: '最后 1 对' },
    line: [8, 9, 10, 11, 12],
    explain: 'step = 2：切出左段 2 → 4、右段 1 → 3，cur 变为 null。这是最后一对，合并完整条链表就有序。'
  });

  /* 比较 2 与 1 */
  push({
    pos: [[30, BOT_TOP_Y], [42, BOT_TOP_Y], [30, BOT_MID_Y], [42, BOT_MID_Y]],
    cls: { 1: 'active', 2: 'ahead' },
    edges: [[1, 0, 'built'], [2, 3, 'built']],
    pointers: [
      makePointer('a', 'a = 2', 'left', 1),
      makePointer('b', 'b = 1', 'right', 2),
      makePointer('tail', 'tail = dummy', 'curr', null, 20, BOT_OUT_Y)
    ],
    hud: { label: '比较', value: '2 与 1' },
    line: [28, 29],
    explain: '比较 a = 2 与 b = 1：2 ≤ 1 不成立，走 else 分支，先接 1。'
  });

  /* 取 1 */
  push({
    pos: [[30, BOT_TOP_Y], [42, BOT_TOP_Y], [24, BOT_OUT_Y], [42, BOT_MID_Y]],
    cls: { 1: 'active', 2: 'done', 3: 'ahead' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = 2', 'left', 1),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 1', 'curr', 2)
    ],
    hud: { label: '已合并', value: '1 / 4' },
    line: [30, 31],
    explain: '<code>tail.next = b</code> 把 1 接到 dummy 后面；<code>b = b.next</code> 指向 3；tail 后移到 1。'
  });

  /* 比较 2 与 3 */
  push({
    pos: [[30, BOT_TOP_Y], [42, BOT_TOP_Y], [24, BOT_OUT_Y], [42, BOT_MID_Y]],
    cls: { 1: 'active', 2: 'done', 3: 'ahead' },
    edges: [[1, 0, 'built']],
    pointers: [
      makePointer('a', 'a = 2', 'left', 1),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 1', 'curr', 2)
    ],
    hud: { label: '比较', value: '2 与 3' },
    line: [28, 29],
    explain: '比较 2 与 3：2 ≤ 3 成立，走 if 分支，接左段的 2。'
  });

  /* 取 2 */
  push({
    pos: [[30, BOT_TOP_Y], [38, BOT_OUT_Y], [24, BOT_OUT_Y], [42, BOT_MID_Y]],
    cls: { 1: 'done', 2: 'done', 3: 'ahead', 0: 'active' },
    edges: [[2, 1, 'built']],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 2', 'curr', 1)
    ],
    hud: { label: '已合并', value: '2 / 4' },
    line: [29, 31],
    explain: '<code>tail.next = a</code> 把 2 接到 1 后面；<code>a = a.next</code> 指向 4；tail 后移到 2。'
  });

  /* 比较 4 与 3 */
  push({
    pos: [[30, BOT_TOP_Y], [38, BOT_OUT_Y], [24, BOT_OUT_Y], [42, BOT_MID_Y]],
    cls: { 1: 'done', 2: 'done', 3: 'ahead', 0: 'active' },
    edges: [[2, 1, 'built']],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = 3', 'right', 3),
      makePointer('tail', 'tail = 2', 'curr', 1)
    ],
    hud: { label: '比较', value: '4 与 3' },
    line: [28, 29],
    explain: '比较 4 与 3：4 ≤ 3 不成立，走 else 分支，接右段的 3。'
  });

  /* 取 3 */
  push({
    pos: [[30, BOT_TOP_Y], [38, BOT_OUT_Y], [24, BOT_OUT_Y], [52, BOT_OUT_Y]],
    cls: { 0: 'active', 1: 'done', 2: 'done', 3: 'done' },
    edges: [[2, 1, 'built'], [1, 3, 'built']],
    pointers: [
      makePointer('a', 'a = 4', 'left', 0),
      makePointer('b', 'b = null', 'right', null, 30, BOT_MID_Y),
      makePointer('tail', 'tail = 3', 'curr', 3)
    ],
    hud: { label: '已合并', value: '3 / 4' },
    line: [30, 31],
    explain: '<code>tail.next = b</code> 把 3 接到 2 后面；<code>b = null</code>，while 循环结束。'
  });

  /* 补上 4 */
  push({
    pos: [[66, BOT_OUT_Y], [38, BOT_OUT_Y], [24, BOT_OUT_Y], [52, BOT_OUT_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done', 3: 'done' },
    edges: [[2, 1, 'built'], [1, 3, 'built'], [3, 0, 'built']],
    pointers: [makePointer('tail', 'tail = 4', 'curr', 0)],
    hud: { label: '合并完成', value: '1 → 2 → 3 → 4' },
    line: [33, 35],
    explain: 'b 已空，<code>tail.next = a</code> 把 4 接到末尾；step = 2 已覆盖全部节点，合并结束。'
  });

  /* 完成 */
  push({
    pos: [[66, BOT_OUT_Y], [38, BOT_OUT_Y], [24, BOT_OUT_Y], [52, BOT_OUT_Y]],
    cls: { 0: 'done', 1: 'done', 2: 'done new-head', 3: 'done' },
    edges: [[2, 1, 'built'], [1, 3, 'built'], [3, 0, 'built']],
    pointers: [makePointer('head', 'head = 1', 'newhead', 2)],
    hud: { label: '完成', value: '1 → 2 → 3 → 4' },
    line: [16],
    explain: '返回 <code>dummy.next</code>，即节点 1；自底向上归并不需要递归栈，额外空间为 O(1)。'
  });

  return states;
}

/* ───────────────── Java 代码 ───────────────── */

const CODE_TOP_DOWN = [
  'class Solution {',
  '    public ListNode sortList(ListNode head) {',
  '        if (head == null || head.next == null) {',
  '            return head;',
  '        }',
  '        ListNode slow = head;',
  '        ListNode fast = head.next;',
  '        while (fast != null && fast.next != null) {',
  '            slow = slow.next;',
  '            fast = fast.next.next;',
  '        }',
  '        ListNode mid = slow.next;',
  '        slow.next = null;',
  '        ListNode left = sortList(head);',
  '        ListNode right = sortList(mid);',
  '        return merge(left, right);',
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

const CODE_BOTTOM_UP = [
  'class Solution {',
  '    public ListNode sortList(ListNode head) {',
  '        if (head == null || head.next == null) return head;',
  '        int n = 0;',
  '        for (ListNode p = head; p != null; p = p.next) n++;',
  '        ListNode dummy = new ListNode(0, head);',
  '        for (int step = 1; step < n; step <<= 1) {',
  '            ListNode prev = dummy, cur = dummy.next;',
  '            while (cur != null) {',
  '                ListNode left = cur;',
  '                ListNode right = cut(left, step);',
  '                cur = cut(right, step);',
  '                prev = merge(left, right, prev);',
  '            }',
  '        }',
  '        return dummy.next;',
  '    }',
  '',
  '    private ListNode cut(ListNode head, int step) {',
  '        for (int i = 1; i < step && head != null; i++) head = head.next;',
  '        if (head == null) return null;',
  '        ListNode rest = head.next;',
  '        head.next = null;',
  '        return rest;',
  '    }',
  '',
  '    private ListNode merge(ListNode a, ListNode b, ListNode tail) {',
  '        while (a != null && b != null) {',
  '            if (a.val <= b.val) { tail.next = a; a = a.next; }',
  '            else { tail.next = b; b = b.next; }',
  '            tail = tail.next;',
  '        }',
  '        tail.next = a != null ? a : b;',
  '        while (tail.next != null) tail = tail.next;',
  '        return tail;',
  '    }',
  '}'
];

export default {
  id: 148,
  slug: 'sort-list',
  title: '排序链表',
  englishTitle: 'Sort List',
  difficulty: '中等',
  tags: ['链表', '双指针', '分治', '排序', '归并排序'],
  example: {
    input: 'head = [4,2,1,3]',
    output: '1 → 2 → 3 → 4'
  },
  solutions: [
    {
      id: 'top-down',
      num: '01',
      tabLabel: '自顶向下归并',
      tabSmall: 'O(log n) 空间',
      title: '自顶向下归并排序',
      sub: '快慢指针找中点 / 递归排序后合并',
      file: '方法一 / recursion',
      time: 'O(n log n)',
      space: 'O(log n)',
      idea: '用快慢指针找到中点把链表切成两半，递归排序左右两半，再把两个有序链表合并成一个。',
      speed: 980,
      legend: [
        { kind: 'fwd', label: '原始 next' },
        { kind: 'built', label: '归并重连' }
      ],
      scene: {
        type: 'linked-list',
        nodes: VALUES.map(function (value, i) {
          return { id: IDS[i], value: value };
        }),
        rowLabels: [
          { text: '左段 / 链表', top: TOP_Y, cls: 'origin-label' },
          { text: '右段', top: MID_Y, cls: 'origin-label' },
          { text: '合并结果', top: OUT_Y, cls: 'new-label' }
        ]
      },
      code: CODE_TOP_DOWN,
      states: buildTopDown()
    },
    {
      id: 'bottom-up',
      num: '02',
      tabLabel: '自底向上归并',
      tabSmall: 'O(1) 空间',
      title: '自底向上归并（进阶）',
      sub: 'step 从 1 倍增 / 相邻两段就地合并',
      file: '方法二 / bottom-up',
      time: 'O(n log n)',
      space: 'O(1)',
      idea: '不递归：step 从 1 开始倍增，每轮把链表切成若干长度不超过 step 的相邻两段并两两归并，直到整条链表有序。',
      speed: 920,
      legend: [
        { kind: 'fwd', label: '当前 next' },
        { kind: 'built', label: '归并重连' }
      ],
      scene: {
        type: 'linked-list',
        nodes: VALUES.map(function (value, i) {
          return { id: IDS[i], value: value };
        }),
        rowLabels: [
          { text: '左段 / 链表', top: BOT_TOP_Y, cls: 'origin-label' },
          { text: '右段', top: BOT_MID_Y, cls: 'origin-label' },
          { text: '合并结果', top: BOT_OUT_Y, cls: 'new-label' }
        ]
      },
      code: CODE_BOTTOM_UP,
      states: buildBottomUp()
    }
  ]
};
