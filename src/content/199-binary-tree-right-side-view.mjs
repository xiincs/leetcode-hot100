const CASES = [
  { label: '示例 1', values: [1, 2, 3, null, 5, null, 4], output: '[1,3,4]' },
  { label: '示例 2', values: [1, 2, 3, 4, null, null, null, 5], output: '[1,3,4,5]' },
  { label: '示例 3', values: [1, null, 3], output: '[1,3]' },
  { label: '空树', values: [], output: '[]' }
];

const CODE_BFS = [
  'class Solution {',
  '    public List<Integer> rightSideView(TreeNode root) {',
  '        List<Integer> res = new ArrayList<>();',
  '        if (root == null) {',
  '            return res;',
  '        }',
  '        Queue<TreeNode> queue = new LinkedList<>();',
  '        queue.offer(root);',
  '        while (!queue.isEmpty()) {',
  '            int size = queue.size();',
  '            for (int i = 0; i < size; i++) {',
  '                TreeNode node = queue.poll();',
  '                if (i == size - 1) {',
  '                    res.add(node.val);',
  '                }',
  '                if (node.left != null) {',
  '                    queue.offer(node.left);',
  '                }',
  '                if (node.right != null) {',
  '                    queue.offer(node.right);',
  '                }',
  '            }',
  '        }',
  '        return res;',
  '    }',
  '}'
];

const CODE_DFS = [
  'class Solution {',
  '    public List<Integer> rightSideView(TreeNode root) {',
  '        List<Integer> res = new ArrayList<>();',
  '        dfs(root, 0, res);',
  '        return res;',
  '    }',
  '',
  '    private void dfs(TreeNode node, int depth, List<Integer> res) {',
  '        if (node == null) {',
  '            return;',
  '        }',
  '        if (depth == res.size()) {',
  '            res.add(node.val);',
  '        }',
  '        dfs(node.right, depth + 1, res);',
  '        dfs(node.left, depth + 1, res);',
  '    }',
  '}'
];

const RES_TITLE = '右视图 res（层 → 最右节点）';

function inputText(item) {
  if (!item.values.length) return 'root = []';
  return 'root = [' + item.values.map(function (value) {
    return value == null ? 'null' : value;
  }).join(',') + ']';
}

function resText(res) {
  return '[' + res.join(',') + ']';
}

function resEntries(res, freshIndex) {
  return res.map(function (value, index) {
    const entry = { key: '第 ' + (index + 1) + ' 层', value: String(value) };
    if (index === freshIndex) entry.state = 'fresh';
    return entry;
  });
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

function fwdEdges(tree) {
  return tree.edges.map(function (edge) {
    return { from: edge.from, to: edge.to, kind: 'fwd' };
  });
}

/* ───────────────── 方法一：BFS 逐层取最后一个 ───────────────── */

function buildBfs(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '右视图', value: '[]' },
      line: [4, 5],
      explain: 'root 为 null，直接返回空列表，右视图为空。'
    }];
  }

  const states = [];
  const visited = new Set();
  const inQueue = new Set();
  const recorded = new Set();
  const queue = [];
  const res = [];
  let seq = 0;

  function makeNodes(currentId) {
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (visited.has(node.id)) cls = 'done';
      if (inQueue.has(node.id)) cls = 'ahead';
      if (recorded.has(node.id)) {
        cls = visited.has(node.id) ? 'done new-head' : 'new-head';
      }
      if (currentId === node.id) {
        cls = recorded.has(node.id)
          ? 'done new-head'
          : (visited.has(node.id) ? 'done active' : 'active');
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeQueueFrames() {
    return queue.map(function (item, index) {
      return {
        key: 'q' + item.seq,
        name: String(item.node.value),
        sub: index === 0 ? '队首' : '排队',
        status: index === 0 ? 'active' : 'waiting'
      };
    });
  }

  function pointerFor(node) {
    return { key: 'node', text: 'node = ' + node.value, cls: 'curr', node: node.id };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current),
      edges: fwdEdges(tree),
      pointers: opts.pointer ? [opts.pointer] : [],
      frames: makeQueueFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: { title: RES_TITLE, entries: resEntries(res, opts.fresh) }
    });
  }

  queue.push({ node: tree.root, seq: seq++ });
  inQueue.add(tree.root.id);

  push({
    current: null,
    hud: { label: '右视图', value: '[]' },
    line: [3, 7, 8],
    fresh: -1,
    explain: '初始化：结果列表 <code>res</code> 为空，根节点 ' + tree.root.value +
      ' 入队。接下来按层处理，每层的最后一个节点就是从右侧能看到的节点。'
  });

  while (queue.length) {
    const size = queue.length;
    const level = res.length;

    push({
      current: null,
      hud: { label: '第 ' + (level + 1) + ' 层', value: 'size = ' + size },
      line: [9, 10],
      fresh: -1,
      explain: '第 ' + (level + 1) + ' 层开始：<code>size = ' + size +
        '</code>，本层只处理队列里的这 ' + size + ' 个节点。'
    });

    for (let k = 0; k < size; k++) {
      const item = queue.shift();
      const node = item.node;
      inQueue.delete(node.id);
      visited.add(node.id);

      push({
        current: node.id,
        pointer: pointerFor(node),
        hud: { label: '出队', value: node.value + ' · 第 ' + (k + 1) + ' / ' + size + ' 个' },
        line: [12],
        fresh: -1,
        explain: '<code>node = queue.poll()</code>：取出本层第 ' + (k + 1) + ' 个节点 ' +
          node.value + '。'
      });

      const isLast = k === size - 1;
      if (isLast) {
        res.push(node.value);
        recorded.add(node.id);
      }

      const children = [];
      if (node.left) {
        queue.push({ node: node.left, seq: seq++ });
        inQueue.add(node.left.id);
        children.push(node.left.value);
      }
      if (node.right) {
        queue.push({ node: node.right, seq: seq++ });
        inQueue.add(node.right.id);
        children.push(node.right.value);
      }

      const lines = [];
      if (isLast) lines.push(13, 14);
      if (node.left) lines.push(16, 17);
      if (node.right) lines.push(19, 20);
      if (!lines.length) lines.push(16, 19);

      push({
        current: node.id,
        pointer: pointerFor(node),
        hud: { label: '右视图', value: resText(res) },
        line: lines,
        fresh: isLast ? res.length - 1 : -1,
        explain: (isLast
          ? '本层第 ' + size + ' 个节点 ' + node.value + ' 是这一层最右侧的节点，' +
            '加入右视图，<code>res = ' + resText(res) + '</code>。'
          : '节点 ' + node.value + ' 不是本层最后一个节点，右侧会被本层后面的节点挡住，不加入结果。') +
          (children.length
            ? '再把孩子 ' + children.join('、') + ' 入队，留给下一层。'
            : '该节点没有孩子，队列不变。')
      });
    }
  }

  states.push({
    nodes: makeNodes(null),
    edges: fwdEdges(tree),
    pointers: [],
    frames: [],
    hud: { label: '答案', value: resText(res) },
    line: [24],
    explain: '队列为空，所有层都处理完毕，右视图为 <code>' + resText(res) + '</code>。',
    map: { title: RES_TITLE, entries: resEntries(res, -1) }
  });

  return states;
}

/* ───────────────── 方法二：右优先 DFS 按深度记录 ───────────────── */

function buildDfs(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '右视图', value: '[]' },
      line: [4, 9, 10],
      explain: 'root 为 null，<code>dfs(null, 0, res)</code> 直接返回，右视图为空。'
    }];
  }

  const states = [];
  const processed = new Set();
  const recorded = new Set();
  const stack = [];
  const res = [];

  function makeNodes(currentId) {
    const onStack = new Set(stack.map(function (frame) { return frame.node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (processed.has(node.id)) cls = 'done';
      if (onStack.has(node.id)) cls = 'ahead';
      if (recorded.has(node.id)) {
        cls = processed.has(node.id) ? 'done new-head' : 'new-head';
      }
      if (currentId === node.id) {
        cls = recorded.has(node.id)
          ? 'done new-head'
          : (processed.has(node.id) ? 'done active' : 'active');
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames() {
    return stack.map(function (frame) {
      return {
        key: frame.key,
        name: 'dfs(' + frame.node.value + ')',
        sub: 'depth = ' + frame.depth,
        status: frame.status
      };
    });
  }

  function pointerFor(node) {
    return { key: 'node', text: 'node = ' + node.value, cls: 'curr', node: node.id };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current ? opts.current.id : null),
      edges: fwdEdges(tree),
      pointers: opts.node ? [pointerFor(opts.node)] : [],
      frames: makeFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: { title: RES_TITLE, entries: resEntries(res, opts.fresh == null ? -1 : opts.fresh) }
    });
  }

  function dfs(node, depth, via) {
    const frame = { key: node.id, node: node, depth: depth, status: 'active' };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    if (!via) {
      push({
        current: node,
        node: node,
        hud: { label: '当前深度', value: String(depth) },
        line: [4],
        explain: '调用 <code>dfs(root, 0, res)</code>。先递归右子树，' +
          '所以每个深度第一次访问到的节点一定是最右侧的节点。'
      });
    } else {
      push({
        current: node,
        node: node,
        hud: { label: '当前深度', value: String(depth) },
        line: via === 'right' ? [15] : [16],
        explain: '递归进入' + (via === 'right' ? '右' : '左') + '孩子 ' + node.value +
          '，<code>depth = ' + depth + '</code>。'
      });
    }

    if (depth === res.length) {
      res.push(node.value);
      recorded.add(node.id);
      push({
        current: node,
        node: node,
        hud: { label: '右视图', value: resText(res) },
        line: [12, 13, 14],
        fresh: res.length - 1,
        explain: '<code>depth == res.size()</code>，第一次来到第 ' + (depth + 1) +
          ' 层；由于右优先，节点 ' + node.value + ' 就是这一层最右侧的节点，加入结果。'
      });
    } else {
      push({
        current: node,
        node: node,
        hud: { label: '右视图', value: resText(res) },
        line: [12],
        explain: '第 ' + (depth + 1) + ' 层已经记录过更靠右的节点，节点 ' + node.value +
          ' 会被挡住，不加入结果，继续递归它的孩子。'
      });
    }

    if (node.right) {
      dfs(node.right, depth + 1, 'right');
      frame.status = 'active';
    } else {
      push({
        current: node,
        node: node,
        hud: { label: '当前深度', value: String(depth) },
        line: [9, 10, 15],
        explain: '节点 ' + node.value + ' 没有右孩子，<code>dfs(null, ' + (depth + 1) +
          ', res)</code> 直接返回。'
      });
    }

    if (node.left) {
      dfs(node.left, depth + 1, 'left');
      frame.status = 'active';
    } else {
      push({
        current: node,
        node: node,
        hud: { label: '当前深度', value: String(depth) },
        line: [9, 10, 16],
        explain: '节点 ' + node.value + ' 没有左孩子，<code>dfs(null, ' + (depth + 1) +
          ', res)</code> 直接返回。'
      });
    }

    processed.add(node.id);
    frame.status = 'returned';
    push({
      current: node,
      node: node,
      hud: { label: '当前深度', value: String(depth) },
      line: [15, 16],
      fresh: null,
      explain: '节点 ' + node.value + ' 的左右子树都处理完，返回上一层。'
    });
    stack.pop();
  }

  dfs(tree.root, 0, null);

  states.push({
    nodes: makeNodes(null),
    edges: fwdEdges(tree),
    pointers: [],
    frames: [],
    hud: { label: '答案', value: resText(res) },
    line: [5],
    explain: '所有递归调用返回，右视图为 <code>' + resText(res) + '</code>。',
    map: { title: RES_TITLE, entries: resEntries(res, -1) }
  });

  return states;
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

export default {
  id: 199,
  slug: 'binary-tree-right-side-view',
  title: '二叉树的右视图',
  englishTitle: 'Binary Tree Right Side View',
  difficulty: '中等',
  tags: ['二叉树', '广度优先搜索', '深度优先搜索', '递归'],
  example: {
    input: 'root = [1,2,3,null,5,null,4]',
    output: '[1,3,4]'
  },
  solutions: [
    {
      id: 'bfs-level-last',
      num: '01',
      tabLabel: 'BFS 队列',
      tabSmall: '每层最右',
      title: 'BFS 逐层取最后一个节点',
      sub: '记录每层 size / 第 size 个加入结果',
      file: '方法一 / BFS',
      time: 'O(n)',
      space: 'O(n)',
      idea: '队列逐层遍历二叉树；每轮先记录当前队列长度 size，只处理这 size 个节点。一层中的最后一个节点位于该层最右侧，把它加入右视图。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '当前出队节点' },
        { kind: 'chip ahead', label: '队列中' },
        { kind: 'chip done', label: '已处理' },
        { kind: 'chip match', label: '右侧可见' }
      ],
      code: CODE_BFS,
      cases: CASES.map(makeBfsCase)
    },
    {
      id: 'dfs-right-first',
      num: '02',
      tabLabel: 'DFS 右优先',
      tabSmall: '按深度记录',
      title: '右优先 DFS 记录每层第一个节点',
      sub: '先右后左 / depth == res.size()',
      file: '方法二 / recursion',
      time: 'O(n)',
      space: 'O(h)',
      idea: '按「根 → 右 → 左」的顺序递归。由于每个深度最先访问到的是最右侧节点，所以当 depth 等于当前结果长度时，说明第一次到达该层，把节点值加入右视图。',
      speed: 880,
      legend: [
        { kind: 'chip fresh', label: '当前节点' },
        { kind: 'chip ahead', label: '递归路径' },
        { kind: 'chip done', label: '已处理' },
        { kind: 'chip match', label: '右侧可见' }
      ],
      code: CODE_DFS,
      cases: CASES.map(makeDfsCase)
    }
  ]
};
