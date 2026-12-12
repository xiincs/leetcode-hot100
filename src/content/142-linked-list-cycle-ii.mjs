const START_X = 26;
const END_X = 74;
const NULL_X = 93;
const Y = 54;

const CODE_FLOYD = [
  'class Solution {',
  '    public ListNode detectCycle(ListNode head) {',
  '        ListNode slow = head, fast = head;',
  '        while (fast != null && fast.next != null) {',
  '            slow = slow.next;',
  '            fast = fast.next.next;',
  '            if (slow == fast) {',
  '                ListNode ptr = head;',
  '                while (ptr != slow) {',
  '                    ptr = ptr.next;',
  '                    slow = slow.next;',
  '                }',
  '                return ptr;',
  '            }',
  '        }',
  '        return null;',
  '    }',
  '}'
];

const CODE_HASH = [
  'class Solution {',
  '    public ListNode detectCycle(ListNode head) {',
  '        Set<ListNode> seen = new HashSet<>();',
  '        ListNode node = head;',
  '        while (node != null) {',
  '            if (seen.contains(node)) {',
  '                return node;',
  '            }',
  '            seen.add(node);',
  '            node = node.next;',
  '        }',
  '        return null;',
  '    }',
  '}'
];

const CASES = [
  { label: '环在第二个节点', values: [3, 2, 0, -4], pos: 1 },
  { label: '两节点互指成环', values: [1, 2], pos: 0 },
  { label: '无环', values: [1], pos: -1 }
];

function nodeId(index) {
  return 'n' + (index + 1);
}

function xsFor(count) {
  if (count <= 1) return [50];
  const step = (END_X - START_X) / (count - 1);
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(START_X + step * i);
  return xs;
}

function makeNext(values, pos) {
  const n = values.length;
  return function (index) {
    if (index === null) return null;
    if (index + 1 < n) return index + 1;
    return pos >= 0 ? pos : null;
  };
}

function inputText(item) {
  return item.values.join(' → ') + '（pos = ' + item.pos + '）';
}

function outputText(item) {
  if (item.pos < 0) return 'null';
  return '节点 ' + item.values[item.pos] + '（索引 ' + item.pos + '）';
}

function buildEdges(values, pos) {
  const n = values.length;
  const edges = [];
  for (let i = 0; i < n - 1; i++) {
    edges.push({ from: nodeId(i), to: nodeId(i + 1), kind: 'fwd' });
  }
  if (pos >= 0) {
    edges.push({ from: nodeId(n - 1), to: nodeId(pos), kind: 'rev' });
  }
  return edges;
}

function makeScene(item) {
  return {
    type: 'linked-list',
    nodes: item.values.map(function (value, index) {
      return { id: nodeId(index), value: value };
    }),
    rowLabels: []
  };
}

function buildFloyd(item) {
  const values = item.values;
  const n = values.length;
  const xs = xsFor(n);
  const nextOf = makeNext(values, item.pos);
  const edges = buildEdges(values, item.pos);
  const states = [];

  const rounds = [];
  let slow = 0;
  let fast = 0;
  while (fast !== null && nextOf(fast) !== null) {
    slow = nextOf(slow);
    fast = nextOf(nextOf(fast));
    const meet = slow !== null && slow === fast;
    rounds.push({ slow: slow, fast: fast, meet: meet });
    if (meet) break;
  }
  const last = rounds.length ? rounds[rounds.length - 1] : null;
  const met = !!(last && last.meet);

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

  function pointer(key, text, cls, index) {
    if (index === null) {
      return { key: key, text: text, cls: cls, node: null, unboundX: NULL_X, yRef: nodeId(n - 1) };
    }
    return { key: key, text: text, cls: cls, node: nodeId(index) };
  }

  function nodeText(index) {
    return index === null ? 'null' : '节点 ' + values[index];
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.classes),
      edges: edges,
      pointers: options.pointers,
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain
    });
  }

  push({
    pointers: [
      pointer('slow', 'slow = ' + values[0], 'slow', 0),
      pointer('fast', 'fast = ' + values[0], 'fast', 0)
    ],
    hud: rounds.length
      ? { label: '移动次数', value: '0 / ' + rounds.length }
      : { label: '快慢指针', value: 'slow = fast = 头节点' },
    line: [3],
    explain: '初始化：<code>slow</code> 与 <code>fast</code> 都指向头节点 ' + values[0] +
      '。先用快慢指针判断是否有环，再找入环点。'
  });

  rounds.forEach(function (round, index) {
    const roundNo = index + 1;
    const classes = {};
    if (round.slow !== null) {
      classes[nodeId(round.slow)] = round.meet ? 'done active' : 'active';
    }
    if (round.fast !== null && round.fast !== round.slow) {
      classes[nodeId(round.fast)] = 'ahead';
    }

    const pointers = [
      pointer(
        'slow',
        'slow = ' + (round.slow === null ? 'null' : values[round.slow]),
        'slow',
        round.slow
      ),
      pointer(
        'fast',
        'fast = ' + (round.fast === null ? 'null' : values[round.fast]),
        'fast',
        round.fast
      )
    ];

    if (round.meet) {
      push({
        classes: classes,
        pointers: pointers,
        hud: { label: '相遇', value: nodeText(round.slow) },
        line: [7, 8],
        explain: '第 ' + roundNo + ' 轮：<code>slow</code> 与 <code>fast</code> 在节点 ' +
          values[round.slow] + ' 相遇，说明链表有环。接下来令 <code>ptr = head</code>，寻找入环点。'
      });
      return;
    }

    push({
      classes: classes,
      pointers: pointers,
      hud: { label: '移动次数', value: roundNo + ' / ' + rounds.length },
      line: [5, 6],
      explain: round.fast === null
        ? '第 ' + roundNo + ' 轮：slow 走到节点 ' + values[round.slow] +
          '，fast 越过尾节点变为 null；<code>while</code> 条件不再成立。'
        : '第 ' + roundNo + ' 轮：slow 走到节点 ' + values[round.slow] + '，fast 走到节点 ' +
          values[round.fast] + '；两个指针没有重合，继续循环。'
    });
  });

  if (!met) {
    const finalSlow = last ? last.slow : 0;
    const finalFast = last ? last.fast : 0;
    const classes = {};
    if (finalSlow !== null) classes[nodeId(finalSlow)] = 'active';
    if (finalFast !== null && finalFast !== finalSlow) classes[nodeId(finalFast)] = 'ahead';

    push({
      classes: classes,
      pointers: [
        pointer(
          'slow',
          'slow = ' + (finalSlow === null ? 'null' : values[finalSlow]),
          'slow',
          finalSlow
        ),
        pointer(
          'fast',
          'fast = ' + (finalFast === null ? 'null' : values[finalFast]),
          'fast',
          finalFast
        )
      ],
      hud: { label: '结果', value: 'null' },
      line: [4, 16],
      explain: finalFast === null
        ? 'fast 走到 null，<code>while</code> 条件不成立，循环结束；链表没有环，返回 <code>null</code>。'
        : 'fast 到达尾节点 ' + values[finalFast] +
          '，<code>fast.next == null</code>，循环结束；链表没有环，返回 <code>null</code>。'
    });
    return states;
  }

  const meetIndex = last.slow;
  let ptr = 0;
  let walker = meetIndex;

  const initClasses = {};
  initClasses[nodeId(ptr)] = ptr === walker ? 'done active' : 'active';
  initClasses[nodeId(walker)] = 'done active';
  push({
    classes: initClasses,
    pointers: [
      pointer('ptr', 'ptr = ' + values[ptr], 'head', ptr),
      pointer('slow', 'slow = ' + values[walker], 'slow', walker)
    ],
    hud: { label: '阶段', value: '寻找入环点' },
    line: [8, 9],
    explain: ptr === walker
      ? '相遇点恰好就是头节点：令 <code>ptr = head</code> 后 <code>ptr == slow</code>，内层 while 不执行，ptr 就是入环点。'
      : '令 <code>ptr</code> 指向头节点。设头到入环点距离为 a、入环点到相遇点为 b、环长为 c：slow 走 a+b，fast 走 a+b+kc，速度是两倍，可得 a = (k−1)c + (c−b)。所以 ptr 与 slow 同速前进，必在入环点重合。'
  });

  let guard = 0;
  while (ptr !== walker && guard <= n) {
    ptr = nextOf(ptr);
    walker = nextOf(walker);
    guard += 1;
    const equal = ptr === walker;

    const classes = {};
    classes[nodeId(ptr)] = equal ? 'done active' : 'active';
    classes[nodeId(walker)] = 'done active';

    push({
      classes: classes,
      pointers: [
        pointer('ptr', 'ptr = ' + values[ptr], 'head', ptr),
        pointer('slow', 'slow = ' + values[walker], 'slow', walker)
      ],
      hud: { label: '同速前进', value: guard + ' 步' },
      line: [10, 11],
      explain: equal
        ? 'ptr 与 slow 同时前进一步，在节点 ' + values[ptr] +
          ' 重合；内层 while 条件不再成立，循环结束。'
        : 'ptr 与 slow 同时前进一步：ptr 到节点 ' + values[ptr] + '，slow 到节点 ' +
          values[walker] + '；尚未重合，继续前进。'
    });
  }

  if (ptr !== walker) {
    throw new Error('142 快慢指针入环点推导失败：' + inputText(item));
  }

  const answerClasses = {};
  answerClasses[nodeId(ptr)] = 'done new-head';
  push({
    classes: answerClasses,
    pointers: [
      pointer('ptr', 'ptr = ' + values[ptr], 'head', ptr),
      pointer('slow', 'slow = ' + values[walker], 'slow', walker)
    ],
    hud: { label: '结果', value: '节点 ' + values[ptr] + '（索引 ' + ptr + '）' },
    line: [13],
    explain: '<code>ptr == slow</code>，返回 ptr：节点 ' + values[ptr] +
      ' 就是链表开始入环的第一个节点（索引 ' + ptr + '）。'
  });

  return states;
}

function buildHash(item) {
  const values = item.values;
  const n = values.length;
  const xs = xsFor(n);
  const nextOf = makeNext(values, item.pos);
  const edges = buildEdges(values, item.pos);
  const states = [];
  const seen = [];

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

  function pointer(index) {
    if (index === null) {
      return { key: 'node', text: 'node = null', cls: 'curr', node: null, unboundX: NULL_X, yRef: nodeId(n - 1) };
    }
    return { key: 'node', text: 'node = ' + values[index], cls: 'curr', node: nodeId(index) };
  }

  function seenText() {
    if (!seen.length) return '（空）';
    return seen.map(function (index) { return values[index]; }).join('、');
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.classes),
      edges: edges,
      pointers: options.pointers,
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain
    });
  }

  push({
    pointers: [pointer(0)],
    hud: { label: '已访问节点', value: '（空）' },
    line: [3, 4],
    explain: '初始化：新建哈希集合 <code>seen</code>，<code>node</code> 指向头节点 ' + values[0] +
      '。按顺序访问节点并记录，第一个重复出现的节点就是入环点。'
  });

  let cur = 0;
  while (cur !== null) {
    if (seen.indexOf(cur) !== -1) {
      const classes = {};
      seen.forEach(function (index) { classes[nodeId(index)] = 'done'; });
      classes[nodeId(cur)] = 'done new-head';
      push({
        classes: classes,
        pointers: [pointer(cur)],
        hud: { label: '结果', value: '节点 ' + values[cur] + '（索引 ' + cur + '）' },
        line: [6, 7],
        explain: 'node 再次到达节点 ' + values[cur] + '，它已经在 seen 中：这是第一个重复节点，' +
          '即入环点，返回它（索引 ' + cur + '）。'
      });
      return states;
    }

    const checkClasses = {};
    seen.forEach(function (index) { checkClasses[nodeId(index)] = 'done'; });
    checkClasses[nodeId(cur)] = 'active';
    push({
      classes: checkClasses,
      pointers: [pointer(cur)],
      hud: { label: '已访问节点', value: seenText() },
      line: [6],
      explain: seen.length
        ? '检查节点 ' + values[cur] + '：当前 seen = ' + seenText() + '，不包含它，继续。'
        : '检查节点 ' + values[cur] + '：当前 seen 为空，不包含它，继续。'
    });

    seen.push(cur);
    const next = nextOf(cur);

    const addClasses = {};
    seen.forEach(function (index) { addClasses[nodeId(index)] = 'done'; });
    if (next !== null) addClasses[nodeId(next)] = 'active';
    push({
      classes: addClasses,
      pointers: [pointer(next)],
      hud: { label: '已访问节点', value: seenText() },
      line: [9, 10],
      explain: '节点 ' + values[cur] + ' 不在 seen 中，加入集合' +
        (next === null
          ? '；node 变为 null，遍历结束。'
          : '；node 后移到节点 ' + values[next] + '。')
    });

    cur = next;
  }

  const finalClasses = {};
  seen.forEach(function (index) { finalClasses[nodeId(index)] = 'done'; });
  push({
    classes: finalClasses,
    pointers: [pointer(null)],
    hud: { label: '结果', value: 'null' },
    line: [12],
    explain: 'node 为 null，<code>while</code> 循环结束，seen 中没有重复节点：链表没有环，返回 <code>null</code>。'
  });

  return states;
}

function makeFloydCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: outputText(item),
    scene: makeScene(item),
    states: buildFloyd(item)
  };
}

function makeHashCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: outputText(item),
    scene: makeScene(item),
    states: buildHash(item)
  };
}

export default {
  id: 142,
  slug: 'linked-list-cycle-ii',
  title: '环形链表 II',
  englishTitle: 'Linked List Cycle II',
  difficulty: '中等',
  tags: ['链表', '双指针', '哈希表'],
  example: {
    input: '3 → 2 → 0 → -4（pos = 1）',
    output: '节点 2（索引 1）'
  },
  solutions: [
    {
      id: 'floyd',
      num: '01',
      tabLabel: '快慢指针',
      tabSmall: 'O(1) 空间',
      title: '快慢指针找入环点',
      sub: '先找相遇点 / 再同速追赶 / 重合即入口',
      file: '方法一 / 快慢指针',
      time: 'O(n)',
      space: 'O(1)',
      idea: '快慢指针先找到环内相遇点，再让 ptr 从头节点与 slow 同速前进，重合处就是入环点。',
      speed: 1050,
      legend: [
        { kind: 'fwd', label: 'next' },
        { kind: 'rev', label: '环回边' }
      ],
      code: CODE_FLOYD,
      cases: CASES.map(makeFloydCase)
    },
    {
      id: 'hash-set',
      num: '02',
      tabLabel: '哈希表',
      tabSmall: 'O(n) 空间',
      title: '哈希集合找入口',
      sub: '按序记录节点 / 首个重复节点即入口',
      file: '方法二 / HashSet',
      time: 'O(n)',
      space: 'O(n)',
      idea: '按顺序把节点放入 HashSet，第一个重复出现的节点就是入环点。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: 'next' },
        { kind: 'rev', label: '环回边' }
      ],
      code: CODE_HASH,
      cases: CASES.map(makeHashCase)
    }
  ]
};
