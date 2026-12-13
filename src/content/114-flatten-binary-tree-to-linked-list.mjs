const CASES = [
  { label: '示例 1', values: [1, 2, 5, 3, 4, null, 6], output: '[1,null,2,null,3,null,4,null,5,null,6]' },
  { label: '空树', values: [], output: '[]' },
  { label: '单节点', values: [0], output: '[0]' },
  { label: '只有左链', values: [1, 2, null, 3], output: '[1,null,2,null,3]' }
];

const CODE_COLLECT = [
  'class Solution {',
  '    public void flatten(TreeNode root) {',
  '        List<TreeNode> nodes = new ArrayList<>();',
  '        preorder(root, nodes);',
  '        for (int i = 0; i < nodes.size(); i++) {',
  '            TreeNode node = nodes.get(i);',
  '            node.left = null;',
  '            node.right = i + 1 < nodes.size() ? nodes.get(i + 1) : null;',
  '        }',
  '    }',
  '',
  '    private void preorder(TreeNode node, List<TreeNode> nodes) {',
  '        if (node == null) {',
  '            return;',
  '        }',
  '        nodes.add(node);',
  '        preorder(node.left, nodes);',
  '        preorder(node.right, nodes);',
  '    }',
  '}'
];

const CODE_ITERATIVE = [
  'class Solution {',
  '    public void flatten(TreeNode root) {',
  '        TreeNode curr = root;',
  '        while (curr != null) {',
  '            if (curr.left != null) {',
  '                TreeNode prev = curr.left;',
  '                while (prev.right != null) {',
  '                    prev = prev.right;',
  '                }',
  '                prev.right = curr.right;',
  '                curr.right = curr.left;',
  '                curr.left = null;',
  '            }',
  '            curr = curr.right;',
  '        }',
  '    }',
  '}'
];

function inputText(item) {
  if (!item.values.length) return 'root = []';
  return 'root = [' + item.values.map(function (value) {
    return value == null ? 'null' : value;
  }).join(',') + ']';
}

/* ───────────────── 建树与布局 ───────────────── */

function prepare(values) {
  if (!values.length || values[0] == null) {
    return { root: null, nodes: [], edges: [] };
  }

  let nextId = 0;
  function makeNode(value, parent) {
    return {
      id: 't' + (nextId++),
      value: value,
      parent: parent,
      left: null,
      right: null,
      depth: 0,
      x: 50,
      y: 50
    };
  }

  const root = makeNode(values[0], null);
  const nodes = [root];
  const queue = [root];
  let i = 1;

  while (queue.length && i < values.length) {
    const node = queue.shift();

    if (i < values.length) {
      const leftValue = values[i++];
      if (leftValue != null) {
        const child = makeNode(leftValue, node);
        node.left = child;
        nodes.push(child);
        queue.push(child);
      }
    }

    if (i < values.length) {
      const rightValue = values[i++];
      if (rightValue != null) {
        const child = makeNode(rightValue, node);
        node.right = child;
        nodes.push(child);
        queue.push(child);
      }
    }
  }

  (function assignDepth(node, depth) {
    if (!node) return;
    node.depth = depth;
    assignDepth(node.left, depth + 1);
    assignDepth(node.right, depth + 1);
  })(root, 0);

  let maxDepth = 0;
  nodes.forEach(function (node) {
    if (node.depth > maxDepth) maxDepth = node.depth;
  });

  nodes.forEach(function (node) {
    node.y = maxDepth === 0 ? 50 : 34 + (node.depth / maxDepth) * 46;
  });

  const inorder = [];
  (function walk(node) {
    if (!node) return;
    walk(node.left);
    inorder.push(node);
    walk(node.right);
  })(root);

  inorder.forEach(function (node, index) {
    node.x = inorder.length === 1
      ? 50
      : ((index + 1) / (inorder.length + 1)) * 100;
  });

  const edges = [];
  nodes.forEach(function (node) {
    if (node.left) edges.push({ from: node.id, to: node.left.id });
    if (node.right) edges.push({ from: node.id, to: node.right.id });
  });

  return { root: root, nodes: nodes, edges: edges };
}

function makeScene(tree) {
  if (!tree.root) {
    return {
      type: 'binary-tree',
      nodes: [{ id: 'nullRoot', ghost: true, label: 'null' }],
      rowLabels: []
    };
  }
  return {
    type: 'binary-tree',
    nodes: tree.nodes.map(function (node) {
      return { id: node.id, value: node.value };
    }),
    rowLabels: []
  };
}

function preorderNodes(tree) {
  const list = [];
  (function walk(node) {
    if (!node) return;
    list.push(node);
    walk(node.left);
    walk(node.right);
  })(tree.root);
  return list;
}

function chainPositions(list) {
  const n = list.length;
  const pos = {};
  list.forEach(function (node, index) {
    pos[node.id] = {
      x: n === 1 ? 50 : 18 + (index / (n - 1)) * 64,
      y: n === 1 ? 50 : 34 + (index / (n - 1)) * 46
    };
  });
  return pos;
}

function chainText(list) {
  return list.map(function (node) { return node.value; }).join(' → ');
}

function edgeKey(from, to) {
  return from + '>' + to;
}

function edgesFromMaps(tree, leftOf, rightOf, built) {
  const edges = [];
  tree.nodes.forEach(function (node) {
    const left = leftOf.get(node.id);
    const right = rightOf.get(node.id);
    if (left) {
      edges.push({
        from: node.id,
        to: left.id,
        kind: built.has(edgeKey(node.id, left.id)) ? 'built' : 'fwd'
      });
    }
    if (right) {
      edges.push({
        from: node.id,
        to: right.id,
        kind: built.has(edgeKey(node.id, right.id)) ? 'built' : 'fwd'
      });
    }
  });
  return edges;
}

function sequenceEntries(list, freshIndex) {
  return list.map(function (node, index) {
    const entry = { key: 'nodes[' + index + ']', value: String(node.value) };
    if (index === freshIndex) entry.state = 'fresh';
    return entry;
  });
}

/* ───────────────── 方法一：先序收集后重建 ───────────────── */

function buildCollect(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '展开结果', value: '[]' },
      line: [3, 4, 13, 14],
      explain: 'root 为 null，<code>preorder(null, nodes)</code> 直接返回，没有节点需要展开。'
    }];
  }

  const states = [];
  const collected = [];
  const collectedSet = new Set();
  const frames = [];
  const leftOf = new Map();
  const rightOf = new Map();
  const built = new Set();

  tree.nodes.forEach(function (node) {
    leftOf.set(node.id, node.left);
    rightOf.set(node.id, node.right);
  });

  const order = preorderNodes(tree);
  const chain = chainPositions(order);

  function makeNodes(currentId, nextId) {
    const onStack = new Set(frames.map(function (frame) { return frame.node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (collectedSet.has(node.id)) cls = 'done';
      if (onStack.has(node.id)) cls = 'ahead';
      if (currentId === node.id) {
        cls = collectedSet.has(node.id) ? 'done active' : 'active';
      }
      if (nextId === node.id) cls = 'new-head';
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames() {
    return frames.map(function (frame) {
      return {
        key: frame.key,
        name: 'preorder(' + frame.node.value + ')',
        sub: frame.sub || '',
        status: frame.status
      };
    });
  }

  function pointer(node, text, cls) {
    return { key: text.indexOf('i =') === 0 ? 'i' : 'node', text: text, cls: cls, node: node.id };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.currentId, opts.nextId),
      edges: edgesFromMaps(tree, leftOf, rightOf, built),
      pointers: opts.pointers || [],
      frames: makeFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: { title: '先序序列 nodes（收集顺序）', entries: sequenceEntries(collected, opts.fresh) }
    });
  }

  function dfs(node, via) {
    const frame = { key: node.id, node: node, status: 'active', sub: via == null ? '根' : via };
    if (frames.length) frames[frames.length - 1].status = 'waiting';
    frames.push(frame);

    push({
      currentId: node.id,
      pointers: [pointer(node, 'node = ' + node.value, 'curr')],
      hud: { label: '已收集', value: collected.length + ' / ' + order.length },
      line: via == null ? [3, 4] : (via === 'left' ? [17] : [18]),
      fresh: -1,
      explain: via == null
        ? '创建列表 <code>nodes</code> 并调用 <code>preorder(root, nodes)</code>。' +
          '先序遍历会按「根 → 左 → 右」的次序访问节点。'
        : '递归进入' + (via === 'left' ? '左' : '右') + '孩子 ' + node.value + '。'
    });

    collected.push(node);
    collectedSet.add(node.id);

    push({
      currentId: node.id,
      pointers: [pointer(node, 'node = ' + node.value, 'curr')],
      hud: { label: '已收集', value: collected.length + ' / ' + order.length },
      line: [16],
      fresh: collected.length - 1,
      explain: '把节点 ' + node.value + ' 加入 <code>nodes</code>，当前先序序列为 ' +
        '[' + collected.map(function (item) { return item.value; }).join(', ') + ']。'
    });

    if (node.left) {
      dfs(node.left, 'left');
      frame.status = 'active';
    } else {
      push({
        currentId: node.id,
        pointers: [pointer(node, 'node = ' + node.value, 'curr')],
        hud: { label: '已收集', value: collected.length + ' / ' + order.length },
        line: [13, 14, 17],
        fresh: -1,
        explain: '节点 ' + node.value + ' 没有左孩子，<code>preorder(null, nodes)</code> 直接返回。'
      });
    }

    if (node.right) {
      dfs(node.right, 'right');
      frame.status = 'active';
    } else {
      push({
        currentId: node.id,
        pointers: [pointer(node, 'node = ' + node.value, 'curr')],
        hud: { label: '已收集', value: collected.length + ' / ' + order.length },
        line: [13, 14, 18],
        fresh: -1,
        explain: '节点 ' + node.value + ' 没有右孩子，<code>preorder(null, nodes)</code> 直接返回。'
      });
    }

    frame.status = 'returned';
    frame.sub = '返回';
    push({
      currentId: node.id,
      pointers: [pointer(node, 'node = ' + node.value, 'curr')],
      hud: { label: '已收集', value: collected.length + ' / ' + order.length },
      line: [17, 18],
      fresh: -1,
      explain: '节点 ' + node.value + ' 的左右子树都访问完，返回上一层。'
    });
    frames.pop();
  }

  dfs(tree.root, null);

  for (let i = 0; i < order.length; i++) {
    const node = order[i];
    const next = i + 1 < order.length ? order[i + 1] : null;

    leftOf.set(node.id, null);
    rightOf.set(node.id, next);
    if (next) built.add(edgeKey(node.id, next.id));

    const pointers = [pointer(node, 'i = ' + i, 'curr')];
    if (next) pointers.push({ key: 'next', text: 'next = ' + next.value, cls: 'next', node: next.id });

    push({
      currentId: node.id,
      nextId: next ? next.id : null,
      pointers: pointers,
      hud: { label: '已重连', value: (i + 1) + ' / ' + order.length },
      line: [5, 6, 7, 8],
      fresh: i,
      explain: '把第 ' + i + ' 个节点 ' + node.value + ' 的 <code>left</code> 置空，' +
        '<code>right</code> 指向 ' + (next ? '第 ' + (i + 1) + ' 个节点 ' + next.value : 'null') +
        '，按先序顺序逐个重连。'
    });
  }

  const finalNodes = {};
  order.forEach(function (node, index) {
    const pos = chain[node.id];
    finalNodes[node.id] = {
      x: pos.x,
      y: pos.y,
      state: index === 0 ? 'done new-head' : 'done'
    };
  });

  const finalEdges = [];
  for (let i = 0; i + 1 < order.length; i++) {
    finalEdges.push({ from: order[i].id, to: order[i + 1].id, kind: 'built' });
  }

  states.push({
    nodes: finalNodes,
    edges: finalEdges,
    pointers: [],
    frames: [],
    hud: { label: '答案', value: chainText(order) },
    line: [8],
    explain: '所有节点重连完毕，按先序顺序展开为单链表：<code>' + chainText(order) + '</code>。',
    map: { title: '先序序列 nodes（收集顺序）', entries: sequenceEntries(order, -1) }
  });

  return states;
}

/* ───────────────── 方法二：原地迭代展开（O(1) 额外空间） ───────────────── */

function buildIterative(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '展开结果', value: '[]' },
      line: [3, 4],
      explain: 'root 为 null，<code>curr</code> 一开始就是 null，循环不执行，直接结束。'
    }];
  }

  const states = [];
  const done = new Set();
  const order = [];
  const leftOf = new Map();
  const rightOf = new Map();
  const built = new Set();

  tree.nodes.forEach(function (node) {
    leftOf.set(node.id, node.left);
    rightOf.set(node.id, node.right);
  });

  const preorder = preorderNodes(tree);
  const chain = chainPositions(preorder);
  let curr = tree.root;

  function makeNodes(currentNode, prevNode) {
    const nodes = {};
    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (done.has(node.id)) cls = 'done';
      if (prevNode && prevNode.id === node.id) cls = 'ahead';
      if (currentNode && currentNode.id === node.id) {
        cls = done.has(node.id) ? 'done active' : 'active';
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });
    return nodes;
  }

  function prefixEntries(freshIndex) {
    return order.map(function (value, index) {
      const entry = { key: '第 ' + (index + 1) + ' 个', value: String(value) };
      if (index === freshIndex) entry.state = 'fresh';
      return entry;
    });
  }

  function pointersFor(c, p) {
    const out = [];
    if (c) out.push({ key: 'curr', text: 'curr = ' + c.value, cls: 'curr', node: c.id });
    if (p) out.push({ key: 'prev', text: 'prev = ' + p.value, cls: 'prev', node: p.id });
    return out;
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current, opts.prev),
      edges: edgesFromMaps(tree, leftOf, rightOf, built),
      pointers: pointersFor(opts.current, opts.prev),
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: { title: '已展开前缀（先序）', entries: prefixEntries(opts.fresh == null ? -1 : opts.fresh) }
    });
  }

  push({
    current: curr,
    prev: null,
    hud: { label: '已展开', value: '0 / ' + preorder.length },
    line: [3, 4],
    fresh: -1,
    explain: '初始化 <code>curr = root</code>。只要 curr 有左子树，就把左子树移到右边，' +
      '并把它接到原右子树前面。整个过程只改写指针，不需要额外容器。'
  });

  while (curr) {
    const left = leftOf.get(curr.id);

    if (left) {
      let prev = left;

      push({
        current: curr,
        prev: prev,
        hud: { label: '已展开', value: done.size + ' / ' + preorder.length },
        line: [5, 6],
        fresh: -1,
        explain: 'curr = ' + curr.value + ' 有左子树，先找到左子树中最右侧的节点 <code>prev</code>，' +
          '它是左子树先序遍历的最后一个节点。'
      });

      while (rightOf.get(prev.id)) {
        prev = rightOf.get(prev.id);
        push({
          current: curr,
          prev: prev,
          hud: { label: '已展开', value: done.size + ' / ' + preorder.length },
          line: [7, 8],
          fresh: -1,
          explain: '<code>prev.right != null</code>，沿右指针继续走到 ' + prev.value + '，' +
            '直到找到左子树最右侧的节点。'
        });
      }

      const oldRight = rightOf.get(curr.id);
      rightOf.set(prev.id, oldRight);
      if (oldRight) built.add(edgeKey(prev.id, oldRight.id));

      push({
        current: curr,
        prev: prev,
        hud: { label: '已展开', value: done.size + ' / ' + preorder.length },
        line: [10],
        fresh: -1,
        explain: '<code>prev.right = curr.right</code>：把原来的右子树挂到 ' + prev.value +
          ' 的后面' + (oldRight ? '，接上节点 ' + oldRight.value : '（原右子树为空）') + '。'
      });

      rightOf.set(curr.id, left);
      leftOf.set(curr.id, null);
      built.add(edgeKey(curr.id, left.id));

      push({
        current: curr,
        prev: prev,
        hud: { label: '已展开', value: done.size + ' / ' + preorder.length },
        line: [11, 12],
        fresh: -1,
        explain: '<code>curr.right = curr.left</code>，再把 <code>curr.left</code> 置空：' +
          '左子树整体移到右边，成为链表的前半段。'
      });
    } else {
      push({
        current: curr,
        prev: null,
        hud: { label: '已展开', value: done.size + ' / ' + preorder.length },
        line: [5],
        fresh: -1,
        explain: 'curr = ' + curr.value + ' 没有左子树，不需要调整，直接沿右指针前进。'
      });
    }

    done.add(curr.id);
    order.push(curr.value);

    curr = rightOf.get(curr.id);

    push({
      current: curr,
      prev: null,
      hud: { label: '已展开', value: done.size + ' / ' + preorder.length },
      line: [14],
      fresh: order.length - 1,
      explain: curr
        ? '<code>curr = curr.right</code>，前进到节点 ' + curr.value + '。'
        : '<code>curr == null</code>，所有节点都已展开，循环结束。'
    });
  }

  const finalNodes = {};
  preorder.forEach(function (node, index) {
    const pos = chain[node.id];
    finalNodes[node.id] = {
      x: pos.x,
      y: pos.y,
      state: index === 0 ? 'done new-head' : 'done'
    };
  });

  const finalEdges = [];
  for (let i = 0; i + 1 < preorder.length; i++) {
    finalEdges.push({ from: preorder[i].id, to: preorder[i + 1].id, kind: 'built' });
  }

  states.push({
    nodes: finalNodes,
    edges: finalEdges,
    pointers: [],
    frames: [],
    hud: { label: '答案', value: chainText(preorder) },
    line: [15],
    explain: '循环结束，所有 <code>left</code> 都为空，<code>right</code> 按先序顺序连成单链表：' +
      '<code>' + chainText(preorder) + '</code>。',
    map: { title: '已展开前缀（先序）', entries: prefixEntries(-1) }
  });

  return states;
}

function makeCollectCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildCollect(tree)
  };
}

function makeIterativeCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildIterative(tree)
  };
}

export default {
  id: 114,
  slug: 'flatten-binary-tree-to-linked-list',
  title: '二叉树展开为链表',
  englishTitle: 'Flatten Binary Tree to Linked List',
  difficulty: '中等',
  tags: ['二叉树', '深度优先搜索', '链表', '原地算法'],
  example: {
    input: 'root = [1,2,5,3,4,null,6]',
    output: '[1,null,2,null,3,null,4,null,5,null,6]'
  },
  solutions: [
    {
      id: 'preorder-rebuild',
      num: '01',
      tabLabel: '先序收集',
      tabSmall: '重建指针',
      title: '先序遍历后重建指针',
      sub: '收集先序节点 / 依次改写 left 与 right',
      file: '方法一 / preorder',
      time: 'O(n)',
      space: 'O(n)',
      idea: '先按先序遍历把所有节点收集到列表中，再顺序改写每个节点的指针：left 置空，right 指向列表中的下一个节点。思路直观，但需要 O(n) 的列表空间。',
      speed: 860,
      legend: [
        { kind: 'fwd', label: '原有指针' },
        { kind: 'built', label: '新 right 指针' },
        { kind: 'chip fresh', label: '当前节点' },
        { kind: 'chip ahead', label: '递归栈中' },
        { kind: 'chip done', label: '已收集' }
      ],
      code: CODE_COLLECT,
      cases: CASES.map(makeCollectCase)
    },
    {
      id: 'iterative-o1',
      num: '02',
      tabLabel: '原地展开',
      tabSmall: 'O(1) 空间',
      title: '原地迭代展开',
      sub: '左子树最右节点 / 接入原右子树',
      file: '方法二 / O(1)',
      time: 'O(n)',
      space: 'O(1)',
      idea: '对每个 curr，如果它有左子树，就找到左子树中最右侧的节点 prev，把 curr 的原右子树接到 prev 后面，再把整个左子树移到 curr 右边并把 left 置空。指针只被改写，不需要额外容器。',
      speed: 900,
      legend: [
        { kind: 'built', label: '新 right 指针' },
        { kind: 'chip fresh', label: '当前 curr' },
        { kind: 'chip ahead', label: 'predecessor prev' },
        { kind: 'chip done', label: '已展开前缀' }
      ],
      code: CODE_ITERATIVE,
      cases: CASES.map(makeIterativeCase)
    }
  ]
};
