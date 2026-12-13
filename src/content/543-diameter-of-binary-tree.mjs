const CASES = [
  { label: '示例 1', values: [1, 2, 3, 4, 5], output: '3' },
  { label: '示例 2', values: [1, 2], output: '1' },
  { label: '单节点', values: [1], output: '0' },
  { label: '直径不经过根', values: [1, 2, 7, 3, 4, null, null, 5, null, null, 6], output: '4' }
];

const CODE_DFS = [
  'class Solution {',
  '    private int best = 0;',
  '',
  '    public int diameterOfBinaryTree(TreeNode root) {',
  '        height(root);',
  '        return best;',
  '    }',
  '',
  '    private int height(TreeNode node) {',
  '        if (node == null) {',
  '            return 0;',
  '        }',
  '        int left = height(node.left);',
  '        int right = height(node.right);',
  '        best = Math.max(best, left + right);',
  '        return Math.max(left, right) + 1;',
  '    }',
  '}'
];

const CODE_BFS = [
  'class Solution {',
  '    private Map<TreeNode, List<TreeNode>> graph = new HashMap<>();',
  '',
  '    public int diameterOfBinaryTree(TreeNode root) {',
  '        build(root, null);',
  '        TreeNode far = bfs(root).node;',
  '        return bfs(far).dist;',
  '    }',
  '',
  '    private void build(TreeNode node, TreeNode parent) {',
  '        if (node == null) {',
  '            return;',
  '        }',
  '        graph.put(node, new ArrayList<>());',
  '        if (parent != null) {',
  '            graph.get(node).add(parent);',
  '            graph.get(parent).add(node);',
  '        }',
  '        build(node.left, node);',
  '        build(node.right, node);',
  '    }',
  '',
  '    private Pair bfs(TreeNode start) {',
  '        Queue<TreeNode> queue = new LinkedList<>();',
  '        Map<TreeNode, Integer> dist = new HashMap<>();',
  '        queue.offer(start);',
  '        dist.put(start, 0);',
  '        TreeNode far = start;',
  '        while (!queue.isEmpty()) {',
  '            TreeNode node = queue.poll();',
  '            if (dist.get(node) > dist.get(far)) {',
  '                far = node;',
  '            }',
  '            for (TreeNode next : graph.get(node)) {',
  '                if (dist.containsKey(next)) {',
  '                    continue;',
  '                }',
  '                dist.put(next, dist.get(node) + 1);',
  '                queue.offer(next);',
  '            }',
  '        }',
  '        return new Pair(far, dist.get(far));',
  '    }',
  '',
  '    private static class Pair {',
  '        TreeNode node;',
  '        int dist;',
  '',
  '        Pair(TreeNode node, int dist) {',
  '            this.node = node;',
  '            this.dist = dist;',
  '        }',
  '    }',
  '}'
];

function inputText(item) {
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

function edgesFor(tree, markedEdges) {
  const marked = markedEdges || new Set();
  return tree.edges.map(function (edge) {
    const forward = edge.from + '>' + edge.to;
    const backward = edge.to + '>' + edge.from;
    return {
      from: edge.from,
      to: edge.to,
      kind: (marked.has(forward) || marked.has(backward)) ? 'rev' : 'fwd'
    };
  });
}

/* ───────────────── 解法一：后序 DFS 求高度 ───────────────── */

function buildDfs(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '直径', value: '0' },
      line: [5, 10, 11],
      explain: 'root 为 null，<code>height(null)</code> 返回 0，best 保持 0，空树直径为 0。'
    }];
  }

  const states = [];
  const heights = new Map();
  const done = new Set();
  const stack = [];
  let best = 0;
  let bestPath = new Set();
  let bestEdges = new Set();

  function makeNodes(currentId) {
    const onStack = new Set(stack.map(function (frame) { return frame.node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (done.has(node.id)) cls = 'done';
      if (bestPath.has(node.id)) cls = 'new-head';
      if (onStack.has(node.id)) cls = 'ahead';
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
        name: 'height(' + frame.node.value + ')',
        sub: frame.sub,
        status: frame.status
      };
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current),
      edges: edgesFor(tree, bestEdges),
      pointers: [],
      frames: makeFrames(),
      hud: { label: '当前直径 best', value: String(best) },
      line: opts.line,
      explain: opts.explain
    });
  }

  function addDeepest(start, pathNodes, pathEdges) {
    let cur = start;
    while (cur) {
      pathNodes.add(cur.id);
      const leftHeight = cur.left ? heights.get(cur.left.id) : 0;
      const rightHeight = cur.right ? heights.get(cur.right.id) : 0;
      if (leftHeight === 0 && rightHeight === 0) return;
      const next = leftHeight >= rightHeight ? cur.left : cur.right;
      pathEdges.add(cur.id + '>' + next.id);
      cur = next;
    }
  }

  function pathFor(node, left, right) {
    const pathNodes = new Set([node.id]);
    const pathEdges = new Set();
    if (node.left && left > 0) {
      pathEdges.add(node.id + '>' + node.left.id);
      addDeepest(node.left, pathNodes, pathEdges);
    }
    if (node.right && right > 0) {
      pathEdges.add(node.id + '>' + node.right.id);
      addDeepest(node.right, pathNodes, pathEdges);
    }
    return { pathNodes: pathNodes, pathEdges: pathEdges };
  }

  function dfs(node, via) {
    const frame = { node: node, sub: 'left = ?', status: 'active' };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    if (!via) {
      push({
        current: node.id,
        line: [5],
        explain: '调用 <code>height(root)</code>，从根节点 ' + node.value +
          ' 开始后序遍历；每个节点都用左右子树高度之和尝试更新直径 best。'
      });
    } else {
      push({
        current: node.id,
        line: via === 'left' ? [13] : [14],
        explain: via === 'left'
          ? '递归进入左孩子 ' + node.value + '，先求它的高度。'
          : '递归进入右孩子 ' + node.value + '，求它的高度。'
      });
    }

    let left = 0;
    if (node.left) {
      frame.sub = 'left = ?';
      dfs(node.left, 'left');
      left = heights.get(node.left.id);
      frame.status = 'active';
      frame.sub = 'left = ' + left;
    } else {
      frame.sub = 'left = 0';
      push({
        current: node.id,
        line: [10, 11, 13],
        explain: '节点 ' + node.value + ' 没有左孩子，<code>height(null)</code> 返回 0，所以 left = 0。'
      });
    }

    let right = 0;
    if (node.right) {
      frame.sub = 'left = ' + left + ', right = ?';
      frame.status = 'active';
      dfs(node.right, 'right');
      right = heights.get(node.right.id);
      frame.status = 'active';
      frame.sub = 'left = ' + left + ', right = ' + right;
    } else {
      frame.sub = 'left = ' + left + ', right = 0';
      push({
        current: node.id,
        line: [10, 11, 14],
        explain: '节点 ' + node.value + ' 没有右孩子，<code>height(null)</code> 返回 0，所以 right = 0。'
      });
    }

    const candidate = left + right;
    const previous = best;
    let updated = false;

    if (candidate > best) {
      best = candidate;
      const result = pathFor(node, left, right);
      bestPath = result.pathNodes;
      bestEdges = result.pathEdges;
      updated = true;
    }

    push({
      current: node.id,
      line: [15],
      explain: '以节点 ' + node.value + ' 为最高点，路径长度是 <code>left + right = ' + left + ' + ' + right +
        ' = ' + candidate + '</code>，' +
        (updated
          ? '大于原直径 ' + previous + '，更新 <code>best = ' + candidate + '</code>，并高亮这条路径。'
          : '没有超过当前直径 ' + best + '，best 保持不变。')
    });

    const height = Math.max(left, right) + 1;
    heights.set(node.id, height);
    done.add(node.id);
    frame.sub = '返回 ' + height;
    frame.status = 'returned';
    push({
      current: node.id,
      line: [16],
      explain: '节点 ' + node.value + ' 的高度是 <code>Math.max(' + left + ', ' + right + ') + 1 = ' +
        height + '</code>，返回给父节点。'
    });
    stack.pop();
  }

  dfs(tree.root, null);

  states.push({
    nodes: makeNodes(null),
    edges: edgesFor(tree, bestEdges),
    pointers: [],
    frames: [],
    hud: { label: '直径', value: String(best) },
    line: [6],
    explain: '后序遍历完成，best 中记录的最大值 ' + best + ' 就是二叉树的直径（高亮的路径达到该长度）。'
  });

  return states;
}

/* ───────────────── 解法二：两次 BFS 找树的直径 ───────────────── */

function buildTwoBfs(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '直径', value: '0' },
      line: [13, 19, 20, 21, 22],
      explain: 'root 为 null，空树直径为 0。'
    }];
  }

  const states = [];
  const visited = new Set();
  const inQueue = new Set();
  const pathSet = new Set();
  const queue = [];
  let seq = 0;
  let parentMap = new Map();

  function pointerFor(node) {
    return { key: 'node', text: 'node = ' + node.value, cls: 'curr', node: node.id };
  }

  function makeQueueFrames() {
    return queue.map(function (item, index) {
      return {
        key: 'q' + item.seq,
        name: String(item.node.value),
        sub: 'd=' + item.dist,
        status: index === 0 ? 'active' : 'waiting'
      };
    });
  }

  function makeNodes(currentId, highlightId) {
    const nodes = {};
    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (visited.has(node.id)) cls = 'done';
      if (pathSet.has(node.id)) cls = 'new-head';
      if (inQueue.has(node.id)) cls = 'ahead';
      if (highlightId === node.id) cls = 'new-head';
      if (currentId === node.id) {
        cls = visited.has(node.id) ? 'done active' : 'active';
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });
    return nodes;
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current, opts.highlightId),
      edges: edgesFor(tree, opts.edges),
      pointers: opts.pointer ? [opts.pointer] : [],
      frames: makeQueueFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  function enqueue(node, dist) {
    queue.push({ node: node, dist: dist, seq: seq++ });
    inQueue.add(node.id);
  }

  function neighborsOf(node) {
    const list = [];
    if (node.parent) list.push(node.parent);
    if (node.left) list.push(node.left);
    if (node.right) list.push(node.right);
    return list;
  }

  /* ── 第一次 BFS：从 root 找最远节点 ── */

  enqueue(tree.root, 0);
  push({
    current: null,
    line: [5, 24, 25, 26, 27],
    hud: { label: '第一次 BFS', value: '起点 ' + tree.root.value + ' · d=0' },
    explain: '先把二叉树建成无向邻接表（父子双向连边），然后第一次 BFS：从根节点 ' +
      tree.root.value + ' 出发，队列记录每个节点到起点的距离。'
  });

  let far = tree.root;
  let farDist = 0;

  while (queue.length) {
    const item = queue.shift();
    inQueue.delete(item.node.id);
    visited.add(item.node.id);

    const farther = item.dist > farDist;
    if (farther) {
      far = item.node;
      farDist = item.dist;
    }

    push({
      current: item.node.id,
      pointer: pointerFor(item.node),
      line: farther ? [30, 31, 32] : [30, 31],
      hud: { label: '第一次 BFS', value: '当前 ' + item.node.value + ' · d=' + item.dist },
      explain: farther
        ? '出队节点 ' + item.node.value + '，距离 ' + item.dist + ' 比之前的最远距离更大，更新最远节点为 ' +
          item.node.value + '。'
        : '出队节点 ' + item.node.value + '，距离 ' + item.dist + '，没有超过当前最远距离 ' + farDist + '。'
    });

    const fresh = neighborsOf(item.node).filter(function (next) {
      return !visited.has(next.id) && !inQueue.has(next.id);
    });
    fresh.forEach(function (next) {
      enqueue(next, item.dist + 1);
    });

    if (!fresh.length) {
      push({
        current: item.node.id,
        pointer: pointerFor(item.node),
        line: [34, 35, 36],
        hud: { label: '队列大小', value: String(queue.length) },
        explain: '节点 ' + item.node.value + ' 没有未访问的邻居，队列不变。'
      });
    } else {
      push({
        current: item.node.id,
        pointer: pointerFor(item.node),
        line: [34, 35, 36, 37, 38, 39],
        hud: { label: '队列大小', value: String(queue.length) },
        explain: '把未访问的邻居 ' + fresh.map(function (next) { return next.value; }).join('、') +
          ' 入队，它们到起点的距离是 ' + (item.dist + 1) + '。'
      });
    }
  }

  push({
    current: null,
    line: [42],
    highlightId: far.id,
    hud: { label: '第一次 BFS', value: '最远 ' + far.value + ' · d=' + farDist },
    explain: '第一次 BFS 结束：离根节点最远的节点是 ' + far.value + '，距离 ' + farDist +
      '。它是直径的一个端点。'
  });

  /* ── 第二次 BFS：从最远节点出发 ── */

  visited.clear();
  inQueue.clear();
  queue.length = 0;
  seq = 0;
  parentMap = new Map();
  pathSet.clear();

  const start2 = far;
  let far2 = start2;
  let farDist2 = 0;

  enqueue(start2, 0);
  push({
    current: null,
    line: [7, 24, 25, 26, 27],
    hud: { label: '第二次 BFS', value: '起点 ' + start2.value + ' · d=0' },
    explain: '第二次 BFS：从 ' + start2.value + ' 出发再找一次最远节点，这次的距离就是直径。'
  });

  while (queue.length) {
    const item = queue.shift();
    inQueue.delete(item.node.id);
    visited.add(item.node.id);

    const farther = item.dist > farDist2;
    if (farther) {
      far2 = item.node;
      farDist2 = item.dist;
    }

    push({
      current: item.node.id,
      pointer: pointerFor(item.node),
      line: farther ? [30, 31, 32] : [30, 31],
      hud: { label: '第二次 BFS', value: '当前 ' + item.node.value + ' · d=' + item.dist },
      explain: farther
        ? '出队节点 ' + item.node.value + '，距离 ' + item.dist + ' 刷新最远距离，更新最远节点为 ' +
          item.node.value + '。'
        : '出队节点 ' + item.node.value + '，距离 ' + item.dist + '，没有超过当前最远距离 ' + farDist2 + '。'
    });

    const fresh = neighborsOf(item.node).filter(function (next) {
      return !visited.has(next.id) && !inQueue.has(next.id);
    });
    fresh.forEach(function (next) {
      parentMap.set(next.id, item.node.id);
      enqueue(next, item.dist + 1);
    });

    if (!fresh.length) {
      push({
        current: item.node.id,
        pointer: pointerFor(item.node),
        line: [34, 35, 36],
        hud: { label: '队列大小', value: String(queue.length) },
        explain: '节点 ' + item.node.value + ' 没有未访问的邻居，队列不变。'
      });
    } else {
      push({
        current: item.node.id,
        pointer: pointerFor(item.node),
        line: [34, 35, 36, 37, 38, 39],
        hud: { label: '队列大小', value: String(queue.length) },
        explain: '把未访问的邻居 ' + fresh.map(function (next) { return next.value; }).join('、') +
          ' 入队，同时记录 BFS 父节点，方便最后还原直径路径。'
      });
    }
  }

  const pathEdges = new Set();
  let cursor = far2.id;
  while (cursor) {
    pathSet.add(cursor);
    if (cursor === start2.id) break;
    const parentId = parentMap.get(cursor);
    if (!parentId) break;
    pathEdges.add(parentId + '>' + cursor);
    cursor = parentId;
  }

  states.push({
    nodes: makeNodes(null),
    edges: edgesFor(tree, pathEdges),
    pointers: [],
    frames: [],
    hud: { label: '直径', value: String(farDist2) },
    line: [7],
    explain: '第二次 BFS 的最远距离是 ' + farDist2 + '：从 ' + start2.value + ' 到 ' + far2.value +
      ' 的路径就是直径，已用橙色边和蓝色节点高亮。'
  });

  return states;
}

function makeDfsCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildDfs(tree)
  };
}

function makeBfsCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildTwoBfs(tree)
  };
}

export default {
  id: 543,
  slug: 'diameter-of-binary-tree',
  title: '二叉树的直径',
  englishTitle: 'Diameter of Binary Tree',
  difficulty: '简单',
  tags: ['二叉树', '深度优先搜索', '广度优先搜索', '递归'],
  example: {
    input: 'root = [1,2,3,4,5]',
    output: '3'
  },
  solutions: [
    {
      id: 'dfs-postorder',
      num: '01',
      tabLabel: '后序 DFS',
      tabSmall: '高度 + 直径',
      title: '后序递归求高度并更新直径',
      sub: 'left + right 更新 best / 返回子树高度',
      file: '方法一 / recursion',
      time: 'O(n)',
      space: 'O(h)',
      idea: '后序遍历求每个子树的高度；经过当前节点的最长路径长度等于左右子树高度之和，用全局 best 记录最大值，同时保存这条最佳路径。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '当前节点' },
        { kind: 'chip done', label: '已计算高度' },
        { kind: 'chip match', label: '最佳直径路径' },
        { kind: 'rev', label: '路径上的边' }
      ],
      code: CODE_DFS,
      cases: CASES.map(makeDfsCase)
    },
    {
      id: 'two-bfs',
      num: '02',
      tabLabel: '两次 BFS',
      tabSmall: '树直径通用',
      title: '两次 BFS 找树的直径',
      sub: '无向邻接表 / 两次 BFS',
      file: '方法二 / BFS × 2',
      time: 'O(n)',
      space: 'O(n)',
      idea: '先把二叉树建成无向邻接表；从任意节点 BFS 找到最远节点 u，再从 u 出发 BFS，第二次的最远距离就是树的直径。第一次 BFS 的终点一定是直径的一个端点。',
      speed: 950,
      legend: [
        { kind: 'chip fresh', label: '当前节点' },
        { kind: 'chip ahead', label: '队列中' },
        { kind: 'chip done', label: '已访问' },
        { kind: 'chip match', label: '直径路径' },
        { kind: 'rev', label: '直径路径边' }
      ],
      code: CODE_BFS,
      cases: CASES.map(makeBfsCase)
    }
  ]
};
