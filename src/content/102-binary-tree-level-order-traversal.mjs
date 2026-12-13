const CASES = [
  { label: '示例 1', values: [3, 9, 20, null, null, 15, 7], output: '[[3],[9,20],[15,7]]' },
  { label: '示例 2', values: [1], output: '[[1]]' },
  { label: '示例 3', values: [], output: '[]' },
  { label: '满二叉树', values: [1, 2, 3, 4, 5, 6, 7], output: '[[1],[2,3],[4,5,6,7]]' }
];

const CODE_BFS = [
  'class Solution {',
  '    public List<List<Integer>> levelOrder(TreeNode root) {',
  '        List<List<Integer>> res = new ArrayList<>();',
  '        if (root == null) {',
  '            return res;',
  '        }',
  '        Queue<TreeNode> queue = new LinkedList<>();',
  '        queue.offer(root);',
  '        while (!queue.isEmpty()) {',
  '            int size = queue.size();',
  '            List<Integer> level = new ArrayList<>();',
  '            for (int i = 0; i < size; i++) {',
  '                TreeNode node = queue.poll();',
  '                level.add(node.val);',
  '                if (node.left != null) {',
  '                    queue.offer(node.left);',
  '                }',
  '                if (node.right != null) {',
  '                    queue.offer(node.right);',
  '                }',
  '            }',
  '            res.add(level);',
  '        }',
  '        return res;',
  '    }',
  '}'
];

const CODE_DFS = [
  'class Solution {',
  '    public List<List<Integer>> levelOrder(TreeNode root) {',
  '        List<List<Integer>> res = new ArrayList<>();',
  '        dfs(root, 0, res);',
  '        return res;',
  '    }',
  '',
  '    private void dfs(TreeNode node, int depth, List<List<Integer>> res) {',
  '        if (node == null) {',
  '            return;',
  '        }',
  '        if (depth == res.size()) {',
  '            res.add(new ArrayList<>());',
  '        }',
  '        res.get(depth).add(node.val);',
  '        dfs(node.left, depth + 1, res);',
  '        dfs(node.right, depth + 1, res);',
  '    }',
  '}'
];

const RES_TITLE_BFS = '结果 res：逐层收集的列表';
const RES_TITLE_DFS = '结果 res：按下标分层';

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

function fwdEdges(tree) {
  return tree.edges.map(function (edge) {
    return { from: edge.from, to: edge.to, kind: 'fwd' };
  });
}

function resText(res) {
  return '[' + res.map(function (level) {
    return '[' + level.join(',') + ']';
  }).join(',') + ']';
}

function levelText(level) {
  return '[' + level.map(function (value) { return value; }).join(', ') + ']';
}

function resEntries(res, freshIndex) {
  return res.map(function (level, index) {
    const entry = {
      key: '第 ' + (index + 1) + ' 层',
      value: level.length ? level.join(', ') : '（空）'
    };
    if (freshIndex === index) entry.state = 'fresh';
    return entry;
  });
}

/* ───────────────── 解法一：BFS 队列逐层收集 ───────────────── */

function buildBfs(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '层数', value: '0' },
      line: [4, 5],
      explain: 'root 为 null，直接返回空列表 res，层序遍历结果为空。'
    }];
  }

  const states = [];
  const visited = new Set();
  const inQueue = new Set();
  const queue = [];
  const res = [];
  let seq = 0;

  function makeNodes(currentId) {
    const nodes = {};
    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (visited.has(node.id)) cls = 'done';
      if (inQueue.has(node.id)) cls = 'ahead';
      if (currentId === node.id) {
        cls = visited.has(node.id) ? 'done active' : 'active';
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
      map: opts.map
    });
  }

  queue.push({ node: tree.root, seq: seq++ });
  inQueue.add(tree.root.id);

  push({
    current: null,
    hud: { label: '当前层收集', value: '[]' },
    map: { title: RES_TITLE_BFS, entries: [] },
    line: [3, 7, 8],
    explain: '初始化：创建结果 res 与队列 queue，根节点 ' + tree.root.value + ' 入队。'
  });

  while (queue.length) {
    const size = queue.length;
    const depth = res.length;
    const level = [];

    push({
      current: null,
      hud: { label: '第 ' + (depth + 1) + ' 层', value: 'size = ' + size },
      map: { title: RES_TITLE_BFS, entries: resEntries(res, -1) },
      line: [10, 11],
      explain: '第 ' + (depth + 1) + ' 层开始：<code>size = queue.size() = ' + size +
        '</code>，本轮 for 循环只处理这 ' + size + ' 个节点，它们正好是同一层。'
    });

    for (let k = 0; k < size; k++) {
      const item = queue.shift();
      const node = item.node;
      inQueue.delete(node.id);
      visited.add(node.id);

      push({
        current: node.id,
        pointer: pointerFor(node),
        hud: { label: '出队', value: String(node.value) },
        map: { title: RES_TITLE_BFS, entries: resEntries(res, -1) },
        line: [13],
        explain: '<code>node = queue.poll()</code>：取出本层第 ' + (k + 1) + ' 个节点 ' +
          node.value + '，准备把值加入当前层。'
      });

      level.push(node.value);

      const children = [];
      if (node.left) {
        children.push(node.left);
        queue.push({ node: node.left, seq: seq++ });
        inQueue.add(node.left.id);
      }
      if (node.right) {
        children.push(node.right);
        queue.push({ node: node.right, seq: seq++ });
        inQueue.add(node.right.id);
      }

      let lines;
      if (node.left && node.right) lines = [14, 15, 16, 18, 19];
      else if (node.left) lines = [14, 15, 16];
      else if (node.right) lines = [14, 18, 19];
      else lines = [14, 15, 18];

      push({
        current: node.id,
        pointer: pointerFor(node),
        hud: { label: '当前层收集', value: levelText(level) },
        map: { title: RES_TITLE_BFS, entries: resEntries(res, -1) },
        line: lines,
        explain: '<code>level.add(' + node.value + ')</code>，当前层变为 ' + levelText(level) + '；' +
          (children.length
            ? '再把 ' + children.map(function (child) { return child.value; }).join('、') +
              ' 入队，留给下一层处理。'
            : '该节点没有孩子，队列不变。')
      });
    }

    res.push(level);

    push({
      current: null,
      hud: { label: '已完成层数', value: String(res.length) },
      map: { title: RES_TITLE_BFS, entries: resEntries(res, depth) },
      line: [22],
      explain: '本层处理完毕，把 ' + levelText(level) + ' 加入 res；res 现在有 ' +
        res.length + ' 层。'
    });
  }

  push({
    current: null,
    hud: { label: '层数', value: String(res.length) },
    map: { title: RES_TITLE_BFS, entries: resEntries(res, -1) },
    line: [24],
    explain: '队列为空，所有层都已收集完毕，返回 <code>' + resText(res) + '</code>。'
  });

  return states;
}

/* ───────────────── 解法二：DFS 递归按深度写入 ───────────────── */

function buildDfs(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '层数', value: '0' },
      line: [4, 9, 10],
      explain: 'root 为 null，<code>dfs(null, 0, res)</code> 立即返回，res 为空列表。'
    }];
  }

  const states = [];
  const visited = new Set();
  const stack = [];
  const res = [];

  function makeNodes(currentId) {
    const onStack = new Set(stack.map(function (frame) { return frame.node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (visited.has(node.id)) cls = 'done';
      if (onStack.has(node.id)) cls = 'ahead';
      if (currentId === node.id) {
        cls = visited.has(node.id) ? 'done active' : 'active';
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames() {
    return stack.map(function (frame) {
      return {
        key: frame.node.id,
        name: 'dfs(' + frame.node.value + ')',
        sub: 'depth = ' + frame.depth,
        status: frame.status
      };
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current),
      edges: fwdEdges(tree),
      pointers: [],
      frames: makeFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: opts.map
    });
  }

  function dfs(node, depth, via) {
    const frame = { node: node, depth: depth, status: 'active' };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    if (!via) {
      push({
        current: node.id,
        hud: { label: '当前深度', value: String(depth) },
        map: { title: RES_TITLE_DFS, entries: resEntries(res, -1) },
        line: [4],
        explain: '调用 <code>dfs(root, 0, res)</code>：前序递归，depth 表示节点应写入的层下标。'
      });
    } else {
      push({
        current: node.id,
        hud: { label: '当前深度', value: String(depth) },
        map: { title: RES_TITLE_DFS, entries: resEntries(res, -1) },
        line: via === 'left' ? [16] : [17],
        explain: '递归进入' + (via === 'left' ? '左' : '右') + '孩子 ' + node.value +
          '，<code>depth + 1 = ' + depth + '</code>。'
      });
    }

    if (depth === res.length) {
      res.push([]);
      push({
        current: node.id,
        hud: { label: '新建层', value: '第 ' + (depth + 1) + ' 层' },
        map: { title: RES_TITLE_DFS, entries: resEntries(res, depth) },
        line: [12, 13, 14],
        explain: '<code>depth == res.size()</code>，说明第一次来到第 ' + (depth + 1) +
          ' 层，先为它创建一个空列表。'
      });
    }

    res[depth].push(node.value);
    visited.add(node.id);

    push({
      current: node.id,
      hud: { label: '第 ' + (depth + 1) + ' 层', value: levelText(res[depth]) },
      map: { title: RES_TITLE_DFS, entries: resEntries(res, depth) },
      line: [15],
      explain: '把节点值 ' + node.value + ' 追加到 <code>res[' + depth + ']</code>，第 ' +
        (depth + 1) + ' 层现在是 ' + levelText(res[depth]) + '。'
    });

    if (node.left) {
      dfs(node.left, depth + 1, 'left');
      frame.status = 'active';
    } else {
      push({
        current: node.id,
        hud: { label: '第 ' + (depth + 1) + ' 层', value: levelText(res[depth]) },
        map: { title: RES_TITLE_DFS, entries: resEntries(res, depth) },
        line: [9, 10, 16],
        explain: '节点 ' + node.value + ' 没有左孩子，<code>dfs(null, ' + (depth + 1) +
          ', res)</code> 直接返回。'
      });
    }

    if (node.right) {
      dfs(node.right, depth + 1, 'right');
      frame.status = 'active';
    } else {
      push({
        current: node.id,
        hud: { label: '第 ' + (depth + 1) + ' 层', value: levelText(res[depth]) },
        map: { title: RES_TITLE_DFS, entries: resEntries(res, depth) },
        line: [9, 10, 17],
        explain: '节点 ' + node.value + ' 没有右孩子，<code>dfs(null, ' + (depth + 1) +
          ', res)</code> 直接返回。'
      });
    }

    frame.status = 'returned';
    push({
      current: node.id,
      hud: { label: '第 ' + (depth + 1) + ' 层', value: levelText(res[depth]) },
      map: { title: RES_TITLE_DFS, entries: resEntries(res, depth) },
      line: [18],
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
    hud: { label: '层数', value: String(res.length) },
    map: { title: RES_TITLE_DFS, entries: resEntries(res, -1) },
    line: [5],
    explain: '所有递归调用返回，res 按深度保存了每一层，结果是 <code>' + resText(res) + '</code>。'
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
  id: 102,
  slug: 'binary-tree-level-order-traversal',
  title: '二叉树的层序遍历',
  englishTitle: 'Binary Tree Level Order Traversal',
  difficulty: '中等',
  tags: ['二叉树', '广度优先搜索', '深度优先搜索', '递归'],
  example: {
    input: 'root = [3,9,20,null,null,15,7]',
    output: '[[3],[9,20],[15,7]]'
  },
  solutions: [
    {
      id: 'bfs-queue',
      num: '01',
      tabLabel: 'BFS 队列',
      tabSmall: '每层 size',
      title: '队列逐层收集节点',
      sub: '记录每层 size / 一层结束加入结果',
      file: '方法一 / BFS',
      time: 'O(n)',
      space: 'O(n)',
      idea: '队列保存待处理节点；每轮先记录当前队列长度 size，只弹出这 size 个节点作为一层，并把孩子入队，层结束后把整层加入结果。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '新完成的一层' },
        { kind: 'chip ahead', label: '队列中' },
        { kind: 'chip done', label: '已访问' }
      ],
      code: CODE_BFS,
      cases: CASES.map(makeBfsCase)
    },
    {
      id: 'dfs-depth',
      num: '02',
      tabLabel: 'DFS 递归',
      tabSmall: '深度下标',
      title: '递归按深度写入结果',
      sub: 'depth 对应 res 下标 / 先左后右',
      file: '方法二 / recursion',
      time: 'O(n)',
      space: 'O(h)',
      idea: '前序递归并携带 depth：第一次到达某深度时先创建该层列表，再把节点值追加到 res[depth]；先左后右保证每层从左到右。',
      speed: 880,
      legend: [
        { kind: 'chip fresh', label: '当前处理层' },
        { kind: 'chip ahead', label: '递归栈中' },
        { kind: 'chip done', label: '已加入结果' }
      ],
      code: CODE_DFS,
      cases: CASES.map(makeDfsCase)
    }
  ]
};
