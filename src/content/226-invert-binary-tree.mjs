const CASES = [
  { label: '示例 1', values: [4, 2, 7, 1, 3, 6, 9], output: '[4,7,2,9,6,3,1]' },
  { label: '示例 2', values: [2, 1, 3], output: '[2,3,1]' },
  { label: '空树', values: [], output: '[]' },
  { label: '链状树', values: [1, 2, null, 3, null, 4], output: '[1,null,2,null,3,null,4]' }
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    public TreeNode invertTree(TreeNode root) {',
  '        if (root == null) {',
  '            return null;',
  '        }',
  '        TreeNode temp = root.left;',
  '        root.left = root.right;',
  '        root.right = temp;',
  '        invertTree(root.left);',
  '        invertTree(root.right);',
  '        return root;',
  '    }',
  '}'
];

const CODE_BFS = [
  'class Solution {',
  '    public TreeNode invertTree(TreeNode root) {',
  '        if (root == null) {',
  '            return null;',
  '        }',
  '        Queue<TreeNode> queue = new LinkedList<>();',
  '        queue.offer(root);',
  '        while (!queue.isEmpty()) {',
  '            TreeNode node = queue.poll();',
  '            TreeNode temp = node.left;',
  '            node.left = node.right;',
  '            node.right = temp;',
  '            if (node.left != null) {',
  '                queue.offer(node.left);',
  '            }',
  '            if (node.right != null) {',
  '                queue.offer(node.right);',
  '            }',
  '        }',
  '        return root;',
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

  assignLayout(root);

  return { root: root, nodes: nodes };
}

// 按当前树的中序排名重排 x：交换左右子树后，整个子树会平滑地滑到镜像位置。
function assignLayout(root) {
  const order = [];
  (function walk(node) {
    if (!node) return;
    walk(node.left);
    order.push(node);
    walk(node.right);
  })(root);

  order.forEach(function (node, index) {
    node.x = order.length === 1
      ? 50
      : ((index + 1) / (order.length + 1)) * 100;
  });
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

// highlightParentId 的两条父子边用橙色显示，强调刚刚发生的交换。
function edgesFor(root, highlightParentId) {
  const edges = [];
  (function walk(node) {
    if (!node) return;
    if (node.left) {
      edges.push({
        from: node.id,
        to: node.left.id,
        kind: node.id === highlightParentId ? 'rev' : 'fwd'
      });
    }
    if (node.right) {
      edges.push({
        from: node.id,
        to: node.right.id,
        kind: node.id === highlightParentId ? 'rev' : 'fwd'
      });
    }
    walk(node.left);
    walk(node.right);
  })(root);
  return edges;
}

function makeNodes(tree, opts) {
  const nodes = {};
  tree.nodes.forEach(function (node) {
    let cls = 'idle';
    if (opts.done.has(node.id)) cls = 'done';
    else if (opts.onStack && opts.onStack.has(node.id)) cls = 'ahead';
    if (opts.current === node.id) {
      cls = opts.done.has(node.id) ? 'done active' : 'active';
    }
    if (opts.highlight && opts.highlight.has(node.id)) cls = 'ahead';
    nodes[node.id] = { x: node.x, y: node.y, state: cls };
  });
  return nodes;
}

function swappedChildren(node) {
  const ids = new Set();
  if (node.left) ids.add(node.left.id);
  if (node.right) ids.add(node.right.id);
  return ids;
}

/* ───────────────── 解法一：递归（先交换，再递归） ───────────────── */

function buildRecursive(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '返回', value: 'null' },
      line: [3, 4],
      explain: 'root 为 null，直接返回 null，空树不需要翻转。'
    }];
  }

  const states = [];
  const done = new Set();
  const stack = [];
  const total = tree.nodes.length;

  function makeFrames() {
    return stack.map(function (frame) {
      return {
        key: frame.node.id,
        name: 'invertTree(' + frame.node.value + ')',
        sub: frame.sub,
        status: frame.status
      };
    });
  }

  function push(opts) {
    assignLayout(tree.root);
    const onStack = new Set(stack.map(function (frame) { return frame.node.id; }));
    states.push({
      nodes: makeNodes(tree, {
        done: done,
        current: opts.current,
        onStack: onStack,
        highlight: opts.highlight
      }),
      edges: edgesFor(tree.root, opts.swappedParent),
      pointers: [],
      frames: makeFrames(),
      hud: { label: '已翻转节点', value: done.size + ' / ' + total },
      line: opts.line,
      explain: opts.explain
    });
  }

  function dfs(node, via) {
    const frame = { node: node, sub: '待交换', status: 'active' };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    if (!via) {
      push({
        current: node.id,
        line: [2],
        explain: '调用 <code>invertTree(' + node.value + ')</code>：先交换它的左右孩子，再分别翻转两棵子树。'
      });
    } else {
      push({
        current: node.id,
        line: via === 'left' ? [9] : [10],
        explain: '进入 <code>invertTree(' + node.value + ')</code>：' +
          (via === 'left' ? '它是交换后的左孩子（原右子树），' : '它是交换后的右孩子（原左子树），') +
          '继续对它做同样的翻转。'
      });
    }

    const temp = node.left;
    node.left = node.right;
    node.right = temp;
    frame.sub = '已交换';

    push({
      current: node.id,
      swappedParent: node.id,
      highlight: swappedChildren(node),
      line: [6, 7, 8],
      explain: '交换节点 ' + node.value + ' 的左右孩子：左孩子变为 <code>' +
        (node.left ? node.left.value : 'null') + '</code>，右孩子变为 <code>' +
        (node.right ? node.right.value : 'null') + '</code>。'
    });

    if (node.left) {
      frame.sub = '翻转左子树';
      frame.status = 'active';
      dfs(node.left, 'left');
      frame.status = 'active';
    } else {
      frame.sub = '左子树为空';
      push({
        current: node.id,
        line: [9, 3, 4],
        explain: '交换后节点 ' + node.value + ' 没有左孩子，<code>invertTree(null)</code> 直接返回 null。'
      });
    }

    if (node.right) {
      frame.sub = '翻转右子树';
      frame.status = 'active';
      dfs(node.right, 'right');
      frame.status = 'active';
    } else {
      frame.sub = '右子树为空';
      push({
        current: node.id,
        line: [10, 3, 4],
        explain: '交换后节点 ' + node.value + ' 没有右孩子，<code>invertTree(null)</code> 直接返回 null。'
      });
    }

    done.add(node.id);
    frame.sub = '返回';
    frame.status = 'returned';
    push({
      current: node.id,
      line: [11],
      explain: '节点 ' + node.value + ' 的左右子树都翻转完成，以它为根的子树已经整体镜像，返回该节点。'
    });
    stack.pop();
  }

  dfs(tree.root, null);

  assignLayout(tree.root);
  states.push({
    nodes: makeNodes(tree, { done: done, current: null }),
    edges: edgesFor(tree.root, null),
    pointers: [],
    frames: [],
    hud: { label: '完成', value: '已翻转' },
    line: [11],
    explain: '所有递归调用返回，整棵树完成镜像翻转，返回根节点 ' + tree.root.value + '。'
  });

  return states;
}

/* ───────────────── 解法二：BFS 队列逐层交换 ───────────────── */

function buildBfs(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '返回', value: 'null' },
      line: [3, 4],
      explain: 'root 为 null，直接返回 null，队列不会创建。'
    }];
  }

  const states = [];
  const done = new Set();
  const inQueue = new Set();
  const queue = [];
  const total = tree.nodes.length;

  function makeQueueFrames() {
    return queue.map(function (node, index) {
      return {
        key: node.id,
        name: String(node.value),
        sub: index === 0 ? '队首' : '排队',
        status: index === 0 ? 'active' : 'waiting'
      };
    });
  }

  function push(opts) {
    assignLayout(tree.root);
    states.push({
      nodes: makeNodes(tree, {
        done: done,
        current: opts.current,
        onStack: inQueue,
        highlight: opts.highlight
      }),
      edges: edgesFor(tree.root, opts.swappedParent),
      pointers: opts.pointers || [],
      frames: makeQueueFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  function nodePointer(node) {
    return {
      key: 'node',
      text: 'node = ' + node.value,
      cls: 'curr',
      node: node.id
    };
  }

  queue.push(tree.root);
  inQueue.add(tree.root.id);

  push({
    current: null,
    hud: { label: '队列大小', value: '1' },
    line: [6, 7, 8],
    explain: '初始化：根节点 ' + tree.root.value + ' 入队，队列不为空，开始逐层处理。'
  });

  while (queue.length) {
    const node = queue.shift();
    inQueue.delete(node.id);
    done.add(node.id);

    push({
      current: node.id,
      pointers: [nodePointer(node)],
      hud: { label: '出队', value: String(node.value) },
      line: [9],
      explain: '<code>node = queue.poll()</code>：取出节点 ' + node.value + '，马上交换它的左右孩子。'
    });

    const temp = node.left;
    node.left = node.right;
    node.right = temp;

    push({
      current: node.id,
      pointers: [nodePointer(node)],
      swappedParent: node.id,
      highlight: swappedChildren(node),
      hud: { label: '已处理节点', value: done.size + ' / ' + total },
      line: [10, 11, 12],
      explain: '交换节点 ' + node.value + ' 的左右孩子：左孩子变为 <code>' +
        (node.left ? node.left.value : 'null') + '</code>，右孩子变为 <code>' +
        (node.right ? node.right.value : 'null') + '</code>。' +
        (node.left || node.right ? '它们的整棵子树会一起移动到镜像位置。' : '该节点是叶子，交换两个空孩子，没有变化。')
    });

    const offers = [];
    if (node.left) {
      queue.push(node.left);
      inQueue.add(node.left.id);
      offers.push('left = ' + node.left.value);
    }
    if (node.right) {
      queue.push(node.right);
      inQueue.add(node.right.id);
      offers.push('right = ' + node.right.value);
    }

    if (!offers.length) {
      push({
        current: node.id,
        pointers: [nodePointer(node)],
        hud: { label: '队列大小', value: String(queue.length) },
        line: [13, 16],
        explain: '节点 ' + node.value + ' 是叶子，交换后左右孩子都为空，没有节点需要入队。'
      });
    } else {
      const lines = node.left && node.right
        ? [13, 14, 15, 16, 17, 18]
        : (node.left ? [13, 14, 15] : [16, 17, 18]);
      push({
        current: node.id,
        pointers: [nodePointer(node)],
        hud: { label: '队列大小', value: String(queue.length) },
        line: lines,
        explain: '把交换后的 ' + offers.join('、') + ' 入队，稍后继续翻转它们的子树；队列现在有 ' +
          queue.length + ' 个节点。'
      });
    }
  }

  assignLayout(tree.root);
  states.push({
    nodes: makeNodes(tree, { done: done, current: null }),
    edges: edgesFor(tree.root, null),
    pointers: [],
    frames: [],
    hud: { label: '完成', value: '已翻转' },
    line: [20],
    explain: '队列为空，所有节点都完成了左右交换，整棵树镜像翻转，返回根节点 ' + tree.root.value + '。'
  });

  return states;
}

function makeRecursiveCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildRecursive(tree)
  };
}

function makeBfsCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildBfs(tree)
  };
}

export default {
  id: 226,
  slug: 'invert-binary-tree',
  title: '翻转二叉树',
  englishTitle: 'Invert Binary Tree',
  difficulty: '简单',
  tags: ['二叉树', '深度优先搜索', '广度优先搜索', '递归'],
  example: {
    input: 'root = [4,2,7,1,3,6,9]',
    output: '[4,7,2,9,6,3,1]'
  },
  solutions: [
    {
      id: 'dfs-recursive',
      num: '01',
      tabLabel: '递归 DFS',
      tabSmall: '先交换再递归',
      title: '递归翻转左右子树',
      sub: '交换左右孩子 / 分别递归两棵子树',
      file: '方法一 / recursion',
      time: 'O(n)',
      space: 'O(h)',
      idea: '对每个节点先交换它的左右孩子，再递归翻转交换后的左子树和右子树；空节点直接返回 null。',
      speed: 900,
      legend: [
        { kind: 'fwd', label: '当前父子边' },
        { kind: 'rev', label: '刚交换的边' }
      ],
      code: CODE_RECURSIVE,
      cases: CASES.map(makeRecursiveCase)
    },
    {
      id: 'bfs-queue',
      num: '02',
      tabLabel: 'BFS 队列',
      tabSmall: '逐层交换',
      title: '队列逐层交换孩子',
      sub: '出队即交换 / 孩子继续入队',
      file: '方法二 / BFS',
      time: 'O(n)',
      space: 'O(n)',
      idea: '用队列按层扫描节点：每取出一个节点就交换其左右孩子，再把交换后的两个孩子入队，直到队列为空。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '当前父子边' },
        { kind: 'rev', label: '刚交换的边' }
      ],
      code: CODE_BFS,
      cases: CASES.map(makeBfsCase)
    }
  ]
};
