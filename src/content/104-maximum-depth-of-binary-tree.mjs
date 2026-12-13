const CASES = [
  { label: '示例 1', values: [3, 9, 20, null, null, 15, 7], output: '3' },
  { label: '示例 2', values: [1, null, 2], output: '2' },
  { label: '空树', values: [], output: '0' },
  { label: '满二叉树', values: [4, 2, 6, 1, 3, 5, 7], output: '3' }
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    public int maxDepth(TreeNode root) {',
  '        if (root == null) {',
  '            return 0;',
  '        }',
  '        int left = maxDepth(root.left);',
  '        int right = maxDepth(root.right);',
  '        return Math.max(left, right) + 1;',
  '    }',
  '}'
];

const CODE_BFS = [
  'class Solution {',
  '    public int maxDepth(TreeNode root) {',
  '        if (root == null) {',
  '            return 0;',
  '        }',
  '        Queue<TreeNode> queue = new LinkedList<>();',
  '        queue.offer(root);',
  '        int depth = 0;',
  '        while (!queue.isEmpty()) {',
  '            int size = queue.size();',
  '            depth++;',
  '            for (int i = 0; i < size; i++) {',
  '                TreeNode node = queue.poll();',
  '                if (node.left != null) {',
  '                    queue.offer(node.left);',
  '                }',
  '                if (node.right != null) {',
  '                    queue.offer(node.right);',
  '                }',
  '            }',
  '        }',
  '        return depth;',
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
      depth: 0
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

  // 水平位置取中序排名：每个节点的 x 落在自己的中序序位上，子树不会互相遮挡。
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

function edgeKey(from, to) {
  return from + '>' + to;
}

function edgesFor(tree, traversed) {
  return tree.edges.map(function (edge) {
    return {
      from: edge.from,
      to: edge.to,
      kind: traversed.has(edgeKey(edge.from, edge.to)) ? 'rev' : 'fwd'
    };
  });
}

/* ───────────────── 解法一：后序递归 ───────────────── */

function buildRecursive(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '最大深度', value: '0' },
      line: [3, 4],
      explain: 'root 为 null，触发边界检查直接返回 0，空树的最大深度是 0。'
    }];
  }

  const states = [];
  const done = new Set();
  const traversed = new Set();
  const stack = [];
  const depths = new Map();
  let computed = 0;

  function makeNodes(currentId) {
    const onStack = new Set(stack.map(function (frame) { return frame.node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (done.has(node.id)) cls = 'done';
      else if (onStack.has(node.id)) cls = 'ahead';
      if (currentId === node.id) {
        cls = done.has(node.id) ? 'done active' : 'active';
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames() {
    return stack.map(function (frame) {
      return {
        key: frame.node.id,
        name: 'maxDepth(' + frame.node.value + ')',
        sub: frame.sub,
        status: frame.status
      };
    });
  }

  function push(currentId, line, explain) {
    states.push({
      nodes: makeNodes(currentId),
      edges: edgesFor(tree, traversed),
      pointers: [],
      frames: makeFrames(),
      hud: { label: '已计算节点', value: computed + ' / ' + tree.nodes.length },
      line: line,
      explain: explain
    });
  }

  function dfs(node, via) {
    const frame = { node: node, sub: 'left = ?', status: 'active' };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    if (!via) {
      push(node.id, [2], '调用 <code>maxDepth(' + node.value + ')</code>：空树返回 0，否则返回左右子树深度的较大值加 1。');
    } else {
      push(
        node.id,
        via === 'left' ? [6] : [7],
        via === 'left'
          ? '<code>maxDepth(' + node.value + ')</code> 从父节点的左孩子进入，先继续求它的左子树深度。'
          : '右孩子 <code>' + node.value + '</code> 开始递归，同样先求它自己的左子树深度。'
      );
    }

    let left = 0;
    if (node.left) {
      traversed.add(edgeKey(node.id, node.left.id));
      frame.sub = 'left = ?';
      dfs(node.left, 'left');
      left = depths.get(node.left.id);
      frame.status = 'active';
      frame.sub = 'left = ' + left;
    } else {
      frame.sub = 'left = 0';
      push(
        node.id,
        [3, 4, 6],
        '节点 ' + node.value + ' 没有左孩子：<code>maxDepth(null)</code> 命中边界返回 0，所以 left = 0。'
      );
    }

    let right = 0;
    if (node.right) {
      frame.sub = 'left = ' + left + ', right = ?';
      traversed.add(edgeKey(node.id, node.right.id));
      frame.status = 'active';
      dfs(node.right, 'right');
      right = depths.get(node.right.id);
      frame.status = 'active';
      frame.sub = 'left = ' + left + ', right = ' + right;
    } else {
      frame.sub = 'left = ' + left + ', right = 0';
      push(
        node.id,
        [3, 4, 7],
        '节点 ' + node.value + ' 没有右孩子：<code>maxDepth(null)</code> 返回 0，所以 right = 0。'
      );
    }

    const depth = Math.max(left, right) + 1;
    depths.set(node.id, depth);
    done.add(node.id);
    computed += 1;
    frame.sub = '返回 ' + depth;
    frame.status = 'returned';
    push(
      node.id,
      [8],
      '左右子树深度分别为 ' + left + ' 和 ' + right + '，<code>Math.max(' + left + ', ' + right + ') + 1 = ' +
        depth + '</code>，<code>maxDepth(' + node.value + ')</code> 向上返回 ' + depth + '。'
    );
    stack.pop();
  }

  dfs(tree.root, null);

  states.push({
    nodes: makeNodes(null),
    edges: edgesFor(tree, traversed),
    pointers: [],
    frames: [],
    hud: { label: '最大深度', value: String(depths.get(tree.root.id)) },
    line: [8],
    explain: '整棵树递归完成，根节点返回的值 ' + depths.get(tree.root.id) + ' 就是最大深度。'
  });

  return states;
}

/* ───────────────── 解法二：BFS 层序遍历 ───────────────── */

function buildBfs(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '最大深度', value: '0' },
      line: [3, 4],
      explain: 'root 为 null，直接返回 0，队列不会创建。'
    }];
  }

  const states = [];
  const done = new Set();
  const inQueue = new Set();
  const traversed = new Set();
  const queue = [];
  let depth = 0;

  function makeNodes(currentId) {
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (done.has(node.id)) cls = 'done';
      else if (inQueue.has(node.id)) cls = 'ahead';
      if (currentId === node.id) {
        cls = done.has(node.id) ? 'done active' : 'active';
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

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

  function nodePointer(node) {
    return {
      key: 'node',
      text: 'node = ' + node.value,
      cls: 'curr',
      node: node.id
    };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current),
      edges: edgesFor(tree, traversed),
      pointers: opts.pointers || [],
      frames: makeQueueFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  queue.push(tree.root);
  inQueue.add(tree.root.id);

  push({
    current: null,
    hud: { label: '队列大小', value: '1' },
    line: [6, 7, 8],
    explain: '初始化：根节点 ' + tree.root.value + ' 入队，<code>depth = 0</code>；队列不为空，开始逐层遍历。'
  });

  while (queue.length) {
    const size = queue.length;
    depth += 1;

    push({
      current: null,
      hud: { label: '当前深度', value: String(depth) },
      line: [10, 11, 12],
      explain: '第 ' + depth + ' 层开始：队列里正好有 ' + size + ' 个节点，<code>depth++</code>，' +
        '接下来只处理这 ' + size + ' 个节点，它们的深度都是 ' + depth + '。'
    });

    for (let k = 0; k < size; k++) {
      const node = queue.shift();
      inQueue.delete(node.id);
      done.add(node.id);

      push({
        current: node.id,
        pointers: [nodePointer(node)],
        hud: { label: '出队', value: String(node.value) },
        line: [13],
        explain: '<code>node = queue.poll()</code>：取出本层第 ' + (k + 1) + ' 个节点 ' + node.value +
          '，准备把它的孩子放进下一层。'
      });

      const offers = [];
      if (node.left) {
        traversed.add(edgeKey(node.id, node.left.id));
        queue.push(node.left);
        inQueue.add(node.left.id);
        offers.push('left = ' + node.left.value);
      }
      if (node.right) {
        traversed.add(edgeKey(node.id, node.right.id));
        queue.push(node.right);
        inQueue.add(node.right.id);
        offers.push('right = ' + node.right.value);
      }

      if (!offers.length) {
        push({
          current: node.id,
          pointers: [nodePointer(node)],
          hud: { label: '队列大小', value: String(queue.length) },
          line: [14, 17],
          explain: '节点 ' + node.value + ' 是叶子，左右孩子都为空，没有新节点入队。'
        });
      } else {
        const lines = node.left && node.right
          ? [14, 15, 17, 18]
          : (node.left ? [14, 15] : [17, 18]);
        push({
          current: node.id,
          pointers: [nodePointer(node)],
          hud: { label: '队列大小', value: String(queue.length) },
          line: lines,
          explain: '把 ' + offers.join('、') + ' 入队，它们属于第 ' + (depth + 1) +
            ' 层；队列现在有 ' + queue.length + ' 个节点。'
        });
      }
    }
  }

  push({
    current: null,
    hud: { label: '最大深度', value: String(depth) },
    line: [22],
    explain: '队列为空，所有层都已处理完毕，一共数到 ' + depth + ' 层，返回 <code>depth = ' + depth + '</code>。'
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
  id: 104,
  slug: 'maximum-depth-of-binary-tree',
  title: '二叉树的最大深度',
  englishTitle: 'Maximum Depth of Binary Tree',
  difficulty: '简单',
  tags: ['二叉树', '深度优先搜索', '广度优先搜索', '递归'],
  example: {
    input: 'root = [3,9,20,null,null,15,7]',
    output: '3'
  },
  solutions: [
    {
      id: 'dfs-recursive',
      num: '01',
      tabLabel: '递归 DFS',
      tabSmall: '后序遍历',
      title: '递归求左右子树深度',
      sub: '空节点返回 0 / 左右取较大值 + 1',
      file: '方法一 / recursion',
      time: 'O(n)',
      space: 'O(h)',
      idea: '空节点深度为 0；其余节点的深度等于左右子树深度的较大值再加 1。递归后序遍历整棵树即可。',
      speed: 900,
      legend: [
        { kind: 'fwd', label: '未进入的边' },
        { kind: 'rev', label: '已进入的边' }
      ],
      code: CODE_RECURSIVE,
      cases: CASES.map(makeRecursiveCase)
    },
    {
      id: 'bfs-level',
      num: '02',
      tabLabel: 'BFS 层序',
      tabSmall: '队列',
      title: '队列逐层遍历',
      sub: '记录每层节点数 / 处理完一层深度加一',
      file: '方法二 / BFS',
      time: 'O(n)',
      space: 'O(n)',
      idea: '用队列保存当前层的节点；每轮先记录队列长度 size，弹出这一层的全部节点并把孩子入队，层数不断累加，最后就是最大深度。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '未发现的边' },
        { kind: 'rev', label: '已入队的边' }
      ],
      code: CODE_BFS,
      cases: CASES.map(makeBfsCase)
    }
  ]
};
