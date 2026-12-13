const Y_ORIG = 20;
const Y_COPY = 54;
const Y_MID = 44;
const Y_TOP = 22;
const Y_BOTTOM = 60;
const NULL_X = 94;

const CASES = [
  {
    label: '示例 1 · random 分散',
    values: [7, 13, 11, 10, 1],
    random: [null, 0, 4, 2, 0]
  },
  {
    label: '示例 2 · 两个节点',
    values: [1, 2],
    random: [1, 1]
  },
  {
    label: '示例 3 · 重复值',
    values: [3, 3, 3],
    random: [null, 0, null]
  }
];

function nodeId(index) {
  return 'n' + (index + 1);
}

function copyId(index) {
  return 'c' + (index + 1);
}

function columnXs(count, span) {
  if (count <= 1) return [50];
  const width = span == null ? 72 : span;
  const step = Math.min(13, width / (count - 1));
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(50 + (i - (count - 1) / 2) * step);
  return xs;
}

function inputText(item) {
  return 'head = [' + item.values.map(function (value, i) {
    return '[' + value + ',' + (item.random[i] == null ? 'null' : item.random[i]) + ']';
  }).join(',') + ']';
}

function makePointer(key, text, cls, id) {
  if (id == null) {
    return { key: key, text: text, cls: cls, node: null, unboundX: NULL_X, yPct: Y_MID };
  }
  return { key: key, text: text, cls: cls, node: id };
}

function mapEntries(count, freshIndex, hitIndex) {
  const entries = [];
  for (let i = 0; i < count; i++) {
    let state;
    if (i === freshIndex) state = 'fresh';
    if (i === hitIndex) state = 'hit';
    entries.push({ key: nodeId(i), value: copyId(i), state: state });
  }
  return entries;
}

/* ───────────────── 方法一：哈希表两次遍历 ───────────────── */

function makeHashScene(item) {
  const nodes = [];
  item.values.forEach(function (_, i) {
    nodes.push({ id: nodeId(i), value: item.values[i] });
  });
  item.values.forEach(function (_, i) {
    nodes.push({ id: copyId(i), value: item.values[i] });
  });
  return {
    type: 'linked-list',
    nodes: nodes,
    rowLabels: [
      { text: '原链表', top: Y_ORIG, cls: 'origin-label' },
      { text: '复制链表', top: Y_COPY, cls: 'new-label' }
    ]
  };
}

function buildHashNodes(values, xs, nClasses, cClasses, created) {
  const nodes = {};
  values.forEach(function (value, i) {
    nodes[nodeId(i)] = { x: xs[i], y: Y_ORIG, state: nClasses[i] || 'idle' };
    nodes[copyId(i)] = {
      x: xs[i],
      y: Y_COPY,
      state: i < created ? (cClasses[i] || 'done') : 'is-hidden'
    };
  });
  return nodes;
}

function buildHashEdges(values, random, processed) {
  const edges = [];
  for (let i = 0; i < values.length - 1; i++) {
    edges.push({ from: nodeId(i), to: nodeId(i + 1), kind: 'fwd' });
  }
  for (let i = 0; i < processed && i + 1 < values.length; i++) {
    edges.push({ from: copyId(i), to: copyId(i + 1), kind: 'built' });
  }
  for (let i = 0; i < processed; i++) {
    if (random[i] != null) {
      edges.push({ from: copyId(i), to: copyId(random[i]), kind: 'rev' });
    }
  }
  return edges;
}

function buildHashMap(item) {
  const values = item.values;
  const random = item.random;
  const total = values.length;
  const xs = columnXs(total);
  const states = [];

  function pushState(opts) {
    states.push({
      nodes: buildHashNodes(values, xs, opts.nClasses || {}, opts.cClasses || {}, opts.created || 0),
      edges: buildHashEdges(values, random, opts.processed || 0),
      pointers: opts.pointers || [],
      frames: [],
      map: opts.map,
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  pushState({
    nClasses: {},
    cClasses: {},
    created: 0,
    processed: 0,
    map: { title: 'map：原节点 → 复制节点', entries: [] },
    hud: { label: '哈希表', value: '（空）' },
    line: [3, 6],
    explain: '初始化：新建空哈希表 <code>map</code>；复制链表的节点还没有创建。'
  });

  values.forEach(function (value, i) {
    const nClasses = {};
    const cClasses = {};
    for (let j = 0; j < i; j++) {
      nClasses[j] = 'done';
      cClasses[j] = 'done';
    }
    nClasses[i] = 'active';
    cClasses[i] = 'active';

    pushState({
      nClasses: nClasses,
      cClasses: cClasses,
      created: i + 1,
      processed: 0,
      pointers: [makePointer('cur', 'cur = ' + value, 'curr', nodeId(i))],
      map: { title: 'map：原节点 → 复制节点', entries: mapEntries(i + 1, i, -1) },
      hud: { label: '第 1 遍 · 创建副本', value: (i + 1) + ' / ' + total },
      line: [7, 8],
      explain: 'cur 指向原节点 ' + value + '，执行 <code>map.put(cur, new Node(cur.val))</code>，' +
        '创建副本 ' + copyId(i) + ' 并记录映射。此时副本的 next / random 还都是 null。'
    });
  });

  const nAllDone = {};
  const cAllDone = {};
  values.forEach(function (_, i) {
    nAllDone[i] = 'done';
    cAllDone[i] = 'done';
  });

  pushState({
    nClasses: nAllDone,
    cClasses: cAllDone,
    created: total,
    processed: 0,
    map: { title: 'map：原节点 → 复制节点', entries: mapEntries(total, -1, -1) },
    hud: { label: '第 1 遍完成', value: 'map.size = ' + total },
    line: [7],
    explain: '第一遍结束：所有副本都已创建，map 中有 ' + total +
      ' 组「原节点 → 副本」映射，接下来按映射补全 next 和 random。'
  });

  values.forEach(function (value, i) {
    const nClasses = {};
    const cClasses = {};
    for (let j = 0; j < total; j++) {
      nClasses[j] = 'idle';
      cClasses[j] = j < i ? 'done' : 'idle';
    }
    nClasses[i] = 'active';
    cClasses[i] = 'done active';

    const target = random[i];
    if (target != null) {
      if (target !== i) nClasses[target] = 'ahead';
      if (target !== i) cClasses[target] = 'ahead';
    }

    pushState({
      nClasses: nClasses,
      cClasses: cClasses,
      created: total,
      processed: i + 1,
      pointers: [makePointer('cur', 'cur = ' + value, 'curr', nodeId(i))],
      map: { title: 'map：原节点 → 复制节点', entries: mapEntries(total, -1, i) },
      hud: { label: '第 2 遍 · 设置 next / random', value: (i + 1) + ' / ' + total },
      line: [10, 11, 12, 13],
      explain: '取出 <code>copy = map.get(cur)</code>：<code>copy.next</code> 指向 ' +
        (i + 1 < total ? copyId(i + 1) : '<code>null</code>') + '；' +
        (target == null
          ? '<code>cur.random == null</code>，所以 copy.random 也设为 <code>null</code>。'
          : '<code>copy.random = map.get(cur.random)</code>，即指向 ' + copyId(target) + '。')
    });
  });

  const finalN = {};
  const finalC = {};
  values.forEach(function (_, i) {
    finalN[i] = 'done';
    finalC[i] = 'done';
  });
  finalC[0] = 'done new-head';

  pushState({
    nClasses: finalN,
    cClasses: finalC,
    created: total,
    processed: total,
    pointers: [makePointer('head', 'head = ' + copyId(0), 'newhead', copyId(0))],
    hud: { label: '完成', value: '深拷贝 ' + total + ' 个节点' },
    line: [15],
    explain: '返回 <code>map.get(head)</code>，即复制链表的头节点 ' + copyId(0) +
      '；复制链表的 next 与 random 关系和原链表完全一致，且不引用任何原节点。'
  });

  return states;
}

/* ───────────────── 方法二：原地编织 + 拆分 ───────────────── */

function makeWeaveScene(item) {
  const nodes = [];
  item.values.forEach(function (_, i) {
    nodes.push({ id: nodeId(i), value: item.values[i] });
  });
  item.values.forEach(function (_, i) {
    nodes.push({ id: copyId(i), value: item.values[i] });
  });
  return {
    type: 'linked-list',
    nodeSize: 'clamp(34px, 3.3vw, 48px)',
    nodes: nodes,
    rowLabels: []
  };
}

function buildWeaveNodes(values, interXs, finalXs, nClasses, cClasses, opts) {
  const nodes = {};
  const final = !!(opts && opts.final);
  const created = opts && opts.created != null ? opts.created : values.length;
  values.forEach(function (value, i) {
    nodes[nodeId(i)] = {
      x: final ? finalXs[i] : interXs[2 * i],
      y: final ? Y_TOP : Y_MID,
      state: nClasses[i] || 'idle'
    };
    nodes[copyId(i)] = {
      x: final ? finalXs[i] : interXs[2 * i + 1],
      y: final ? Y_BOTTOM : Y_MID,
      state: i < created ? (cClasses[i] || 'idle') : 'is-hidden'
    };
  });
  return nodes;
}

function buildThreadEdges(total, inserted) {
  const edges = [];
  for (let i = 0; i < total; i++) {
    if (i < inserted) {
      edges.push({ from: nodeId(i), to: copyId(i), kind: 'built' });
      if (i + 1 < total) {
        edges.push({ from: copyId(i), to: nodeId(i + 1), kind: 'fwd' });
      }
    } else if (i + 1 < total) {
      edges.push({ from: nodeId(i), to: nodeId(i + 1), kind: 'fwd' });
    }
  }
  return edges;
}

function buildThreadRandomEdges(total, random, randomCount) {
  const edges = buildThreadEdges(total, total);
  for (let i = 0; i < randomCount; i++) {
    if (random[i] != null) {
      edges.push({ from: copyId(i), to: copyId(random[i]), kind: 'rev' });
    }
  }
  return edges;
}

function buildSplitEdges(total, splitCount, random) {
  const edges = [];
  for (let i = 0; i < total; i++) {
    if (i < splitCount) {
      if (i + 1 < total) {
        edges.push({ from: nodeId(i), to: nodeId(i + 1), kind: 'fwd' });
        edges.push({ from: copyId(i), to: copyId(i + 1), kind: 'built' });
      }
    } else {
      edges.push({ from: nodeId(i), to: copyId(i), kind: 'built' });
      if (i + 1 < total) {
        edges.push({ from: copyId(i), to: nodeId(i + 1), kind: 'fwd' });
      }
    }
  }
  for (let i = 0; i < total; i++) {
    if (random[i] != null) {
      edges.push({ from: copyId(i), to: copyId(random[i]), kind: 'rev' });
    }
  }
  return edges;
}

function buildWeave(item) {
  const values = item.values;
  const random = item.random;
  const total = values.length;
  const interXs = columnXs(2 * total, 86);
  const finalXs = columnXs(total);
  const states = [];

  function pushState(opts) {
    states.push({
      nodes: buildWeaveNodes(
        values,
        interXs,
        finalXs,
        opts.nClasses || {},
        opts.cClasses || {},
        { final: opts.final, created: opts.created }
      ),
      edges: opts.edges,
      pointers: opts.pointers || [],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  pushState({
    nClasses: {},
    cClasses: {},
    created: 0,
    edges: buildThreadEdges(total, 0),
    hud: { label: '原地复制', value: 'n = ' + total },
    line: [3, 6],
    explain: '初始化：不新建额外结构，准备把每个副本直接插入到原节点后面。'
  });

  values.forEach(function (value, i) {
    const nClasses = {};
    const cClasses = {};
    for (let j = 0; j < i; j++) {
      nClasses[j] = 'done';
      cClasses[j] = 'done';
    }
    nClasses[i] = 'active';
    cClasses[i] = 'active';

    pushState({
      nClasses: nClasses,
      cClasses: cClasses,
      created: i + 1,
      edges: buildThreadEdges(total, i + 1),
      pointers: [makePointer('cur', 'cur = ' + value, 'curr', nodeId(i))],
      hud: { label: '第 1 遍 · 插入副本', value: (i + 1) + ' / ' + total },
      line: [6, 7, 8, 9],
      explain: 'cur 指向原节点 ' + value + '：创建副本 ' + copyId(i) +
        '，让 <code>copy.next = cur.next</code>，再令 <code>cur.next = copy</code>，' +
        '把副本插到原节点后面。'
    });
  });

  const nAllDone = {};
  const cAllDone = {};
  values.forEach(function (_, i) {
    nAllDone[i] = 'done';
    cAllDone[i] = 'done';
  });

  pushState({
    nClasses: nAllDone,
    cClasses: cAllDone,
    created: total,
    edges: buildThreadEdges(total, total),
    hud: { label: '第 1 遍完成', value: '交织链表 ' + (2 * total) + ' 个节点' },
    line: [6],
    explain: '第一遍结束：链表变成 n1 → c1 → n2 → c2 → … 的交织结构，' +
      '每个副本都紧跟在自己的原节点后面。'
  });

  values.forEach(function (value, i) {
    const nClasses = {};
    const cClasses = {};
    for (let j = 0; j < total; j++) {
      nClasses[j] = 'idle';
      cClasses[j] = j < i ? 'done' : 'idle';
    }
    nClasses[i] = 'active';
    cClasses[i] = 'done active';

    const target = random[i];
    if (target != null && target !== i) {
      nClasses[target] = 'ahead';
      cClasses[target] = 'ahead';
    }

    const hasRandom = target != null;
    pushState({
      nClasses: nClasses,
      cClasses: cClasses,
      created: total,
      edges: buildThreadRandomEdges(total, random, i + 1),
      pointers: [makePointer('cur', 'cur = ' + value, 'curr', nodeId(i))],
      hud: { label: '第 2 遍 · 设置 random', value: (i + 1) + ' / ' + total },
      line: hasRandom ? [11, 12, 13] : [11, 12],
      explain: hasRandom
        ? '原节点 ' + value + ' 的 random 指向索引 ' + target +
          '：<code>cur.next.random = cur.random.next</code>，直接利用副本紧跟原节点的位置，' +
          '把 ' + copyId(i) + '.random 设成 ' + copyId(target) + '。'
        : '<code>cur.random == null</code>：副本的 random 保持 <code>null</code>，跳过赋值。'
    });
  });

  values.forEach(function (value, i) {
    const nClasses = {};
    const cClasses = {};
    for (let j = 0; j < total; j++) {
      nClasses[j] = j < i ? 'done' : 'idle';
      cClasses[j] = j < i ? 'done' : 'idle';
    }
    nClasses[i] = 'active';
    cClasses[i] = 'active';

    pushState({
      nClasses: nClasses,
      cClasses: cClasses,
      created: total,
      edges: buildSplitEdges(total, i + 1, random),
      pointers: [
        makePointer('cur', 'cur = ' + value, 'curr', nodeId(i)),
        makePointer('copy', 'copy = ' + copyId(i), 'prev', copyId(i))
      ],
      hud: { label: '第 3 遍 · 拆分', value: (i + 1) + ' / ' + total },
      line: [18, 19, 20, 21, 22],
      explain: '拆分第 ' + (i + 1) + ' 对：<code>cur.next = copy.next</code> 恢复原链表的 next，' +
        '<code>copy.next = copy.next.next</code> 让副本直接指向下一个副本；' +
        '然后 cur 前进到下一个原节点。'
    });
  });

  const finalN = {};
  const finalC = {};
  values.forEach(function (_, i) {
    finalN[i] = 'done';
    finalC[i] = 'done';
  });
  finalC[0] = 'done new-head';

  pushState({
    nClasses: finalN,
    cClasses: finalC,
    final: true,
    created: total,
    edges: buildSplitEdges(total, total, random),
    pointers: [makePointer('head', 'head = ' + copyId(0), 'newhead', copyId(0))],
    hud: { label: '完成', value: '深拷贝 ' + total + ' 个节点' },
    line: [24],
    explain: '拆分完成：上方是恢复后的原链表，下方是独立的复制链表 ' +
      values.map(function (_, i) { return copyId(i); }).join(' → ') +
      '；返回 <code>newHead</code> 即 ' + copyId(0) + '，random 关系与原链表一致。'
  });

  return states;
}

/* ───────────────── Java 代码 ───────────────── */

const CODE_HASH = [
  'class Solution {',
  '    public Node copyRandomList(Node head) {',
  '        if (head == null) {',
  '            return null;',
  '        }',
  '        Map<Node, Node> map = new HashMap<>();',
  '        for (Node cur = head; cur != null; cur = cur.next) {',
  '            map.put(cur, new Node(cur.val));',
  '        }',
  '        for (Node cur = head; cur != null; cur = cur.next) {',
  '            Node copy = map.get(cur);',
  '            copy.next = cur.next == null ? null : map.get(cur.next);',
  '            copy.random = cur.random == null ? null : map.get(cur.random);',
  '        }',
  '        return map.get(head);',
  '    }',
  '}'
];

const CODE_WEAVE = [
  'class Solution {',
  '    public Node copyRandomList(Node head) {',
  '        if (head == null) {',
  '            return null;',
  '        }',
  '        for (Node cur = head; cur != null; cur = cur.next.next) {',
  '            Node copy = new Node(cur.val);',
  '            copy.next = cur.next;',
  '            cur.next = copy;',
  '        }',
  '        for (Node cur = head; cur != null; cur = cur.next.next) {',
  '            if (cur.random != null) {',
  '                cur.next.random = cur.random.next;',
  '            }',
  '        }',
  '        Node newHead = head.next;',
  '        Node cur = head;',
  '        while (cur != null) {',
  '            Node copy = cur.next;',
  '            cur.next = copy.next;',
  '            copy.next = copy.next == null ? null : copy.next.next;',
  '            cur = cur.next;',
  '        }',
  '        return newHead;',
  '    }',
  '}'
];

/* ───────────────── 用例与导出 ───────────────── */

function makeCase(item, builder, sceneMaker) {
  return {
    label: item.label,
    input: inputText(item),
    output: inputText(item),
    scene: sceneMaker(item),
    states: builder(item)
  };
}

export default {
  id: 138,
  slug: 'copy-list-with-random-pointer',
  title: '随机链表的复制',
  englishTitle: 'Copy List with Random Pointer',
  difficulty: '中等',
  tags: ['链表', '哈希表'],
  example: {
    input: inputText(CASES[0]),
    output: inputText(CASES[0])
  },
  solutions: [
    {
      id: 'hash-map',
      num: '01',
      tabLabel: '哈希表',
      tabSmall: 'O(n) 空间',
      title: '哈希表两次遍历',
      sub: '先建副本 / 再连 next 和 random',
      file: '方法一 / HashMap',
      time: 'O(n)',
      space: 'O(n)',
      idea: '用 map 记录原节点到副本的映射：第一遍建节点，第二遍按映射设置副本的 next 和 random。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '原链表 next' },
        { kind: 'built', label: '副本 next' },
        { kind: 'rev', label: '副本 random' }
      ],
      code: CODE_HASH,
      cases: CASES.map(function (item) {
        return makeCase(item, buildHashMap, makeHashScene);
      })
    },
    {
      id: 'weave',
      num: '02',
      tabLabel: '原地编织',
      tabSmall: 'O(1) 空间',
      title: '原地复制 + 拆分',
      sub: '副本插在原节点后 / 再拆成两条链',
      file: '方法二 / weave',
      time: 'O(n)',
      space: 'O(1)',
      idea: '把副本直接插在原节点后面，利用 A.random.next 找到副本 random，最后把交织链表拆开。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '原链表 next' },
        { kind: 'built', label: '副本 next' },
        { kind: 'rev', label: 'random' }
      ],
      code: CODE_WEAVE,
      cases: CASES.map(function (item) {
        return makeCase(item, buildWeave, makeWeaveScene);
      })
    }
  ]
};
