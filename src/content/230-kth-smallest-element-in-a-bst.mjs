const CASES = [
  { label: '示例 1', values: [3, 1, 4, null, 2], k: 1, output: '1' },
  { label: '示例 2', values: [5, 3, 6, 2, 4, null, null, 1], k: 3, output: '3' },
  { label: '答案在右子树', values: [3, 1, 4, null, 2], k: 4, output: '4' },
  { label: '最大元素', values: [5, 3, 6, 2, 4, null, null, 1], k: 6, output: '6' }
];

const CODE_INORDER = [
  'class Solution {',
  '    public int kthSmallest(TreeNode root, int k) {',
  '        Deque<TreeNode> stack = new ArrayDeque<>();',
  '        TreeNode node = root;',
  '        while (node != null || !stack.isEmpty()) {',
  '            while (node != null) {',
  '                stack.push(node);',
  '                node = node.left;',
  '            }',
  '            node = stack.pop();',
  '            if (--k == 0) {',
  '                return node.val;',
  '            }',
  '            node = node.right;',
  '        }',
  '        return -1;',
  '    }',
  '}'
];

const CODE_SIZE = [
  'class Solution {',
  '    public int kthSmallest(TreeNode root, int k) {',
  '        // 假设每个节点维护自己子树的节点数 size',
  '        TreeNode node = root;',
  '        while (node != null) {',
  '            int leftSize = node.left == null ? 0 : node.left.size;',
  '            if (k <= leftSize) {',
  '                node = node.left;',
  '            } else if (k == leftSize + 1) {',
  '                return node.val;',
  '            } else {',
  '                k -= leftSize + 1;',
  '                node = node.right;',
  '            }',
  '        }',
  '        return -1;',
  '    }',
  '}'
];

function inputText(item) {
  return 'root = [' + item.values.map(function (value) {
    return value == null ? 'null' : value;
  }).join(',') + '], k = ' + item.k;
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

  // 水平位置按中序排名分配，左右子树互不遮挡。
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

function forwardEdges(tree) {
  return tree.edges.map(function (edge) {
    return { from: edge.from, to: edge.to, kind: 'fwd' };
  });
}

/* ───────────────── 方法一：中序遍历计数 ───────────────── */

function buildInorder(tree, k) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '答案', value: '-1' },
      line: [3, 4, 16],
      explain: 'root 为 null，没有节点可以访问，按题意不会发生。'
    }];
  }

  const states = [];
  const done = new Set();
  const stack = [];
  let seq = 0;
  let node = tree.root;
  let remaining = k;
  let answer = null;

  function makeFrames(highlightTop) {
    return stack.map(function (item, index) {
      const top = index === stack.length - 1;
      return {
        key: item.key,
        name: String(item.node.value),
        sub: top ? '栈顶' : '待弹出',
        status: highlightTop && top ? 'active' : 'waiting'
      };
    });
  }

  function makeNodes(currentId, answerId) {
    const pending = new Set(stack.map(function (item) { return item.node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (item) {
      let cls = 'idle';
      if (done.has(item.id)) cls = 'done';
      if (pending.has(item.id)) cls = 'ahead';
      if (answerId === item.id) cls = 'done new-head';
      else if (currentId === item.id) {
        cls = done.has(item.id) ? 'done active' : 'active';
      }
      nodes[item.id] = { x: item.x, y: item.y, state: cls };
    });

    return nodes;
  }

  function makePointers(current) {
    if (!current) return [];
    return [{ key: 'node', text: 'node = ' + current.value, cls: 'curr', node: current.id }];
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current ? opts.current.id : null, opts.answer ? opts.answer.id : null),
      edges: forwardEdges(tree),
      pointers: makePointers(opts.current),
      frames: makeFrames(opts.highlightTop),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  push({
    current: tree.root,
    highlightTop: false,
    hud: { label: 'k 剩余', value: String(remaining) },
    line: [3, 4],
    explain: '初始化：<code>stack</code> 为空，<code>node = root</code>。' +
      'BST 的中序遍历结果严格递增，所以第 ' + k + ' 个被访问的节点就是答案。'
  });

  while (node || stack.length) {
    while (node) {
      const pushed = node;
      stack.push({ key: 's' + (seq++), node: pushed });
      node = node.left;

      push({
        current: node,
        highlightTop: true,
        hud: { label: 'k 剩余', value: String(remaining) },
        line: [5, 6, 7, 8],
        explain: '把 <code>' + pushed.value + '</code> 压入栈，然后沿左指针走到 ' +
          (node ? '节点 ' + node.value + '。' : 'null，左链结束，准备弹出栈顶。')
      });
    }

    const popped = stack.pop().node;

    push({
      current: popped,
      highlightTop: false,
      hud: { label: 'k 剩余', value: String(remaining) },
      line: [10],
      explain: '弹出栈顶 <code>' + popped.value + '</code>，它是当前中序遍历访问到的节点。'
    });

    remaining--;

    if (remaining === 0) {
      answer = popped;
      push({
        current: null,
        answer: popped,
        highlightTop: false,
        hud: { label: '答案', value: String(popped.value) },
        line: [11, 12],
        explain: '访问到第 ' + k + ' 个节点 ' + popped.value + '，<code>--k == 0</code>，' +
          '它就是第 ' + k + ' 小的元素，直接返回。'
      });
      break;
    }

    push({
      current: popped,
      highlightTop: false,
      hud: { label: 'k 剩余', value: String(remaining) },
      line: [11],
      explain: '<code>--k</code> 后还剩 ' + remaining + ' 个，当前节点不是答案，继续中序遍历。'
    });

    done.add(popped.id);
    node = popped.right;

    push({
      current: node,
      highlightTop: false,
      hud: { label: 'k 剩余', value: String(remaining) },
      line: [14],
      explain: '转向右孩子 ' + (node ? '节点 ' + node.value : 'null') + '，继续中序遍历。'
    });
  }

  states.push({
    nodes: (function () {
      const nodes = {};
      tree.nodes.forEach(function (item) {
        let cls = done.has(item.id) ? 'done' : 'idle';
        if (answer && answer.id === item.id) cls = 'done new-head';
        nodes[item.id] = { x: item.x, y: item.y, state: cls };
      });
      return nodes;
    })(),
    edges: forwardEdges(tree),
    pointers: [],
    frames: [],
    hud: { label: '答案', value: answer ? String(answer.value) : '-1' },
    line: [12],
    explain: answer
      ? '第 ' + k + ' 小的元素是 ' + answer.value + '，返回结果。'
      : '没有找到第 ' + k + ' 个节点，按题意不会发生。'
  });

  return states;
}

/* ───────────────── 方法二：子树大小直接定位（进阶） ───────────────── */

function annotateSizes(node) {
  if (!node) return 0;
  const size = annotateSizes(node.left) + annotateSizes(node.right) + 1;
  node.size = size;
  return size;
}

function collectSubtree(node, set) {
  if (!node) return;
  set.add(node.id);
  collectSubtree(node.left, set);
  collectSubtree(node.right, set);
}

function buildSize(tree, k) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '答案', value: '-1' },
      line: [4, 5, 16],
      explain: 'root 为 null，没有节点可以查找，按题意不会发生。'
    }];
  }

  annotateSizes(tree.root);

  const states = [];
  const hidden = new Set();
  const pathDone = new Set();
  const decisions = [];
  let dseq = 0;
  let remaining = k;
  let answer = null;

  function makeFrames(mode) {
    return decisions.map(function (item, index) {
      const last = index === decisions.length - 1;
      let status = 'waiting';
      if (last) status = mode === 'found' ? 'returned' : (mode === 'active' ? 'active' : 'waiting');
      return {
        key: item.key,
        name: '节点 ' + item.node.value,
        sub: 'left=' + item.leftSize + ' · k=' + item.k,
        status: status
      };
    });
  }

  function makeNodes(currentId, answerId) {
    const nodes = {};

    tree.nodes.forEach(function (item) {
      let cls = 'idle';
      if (hidden.has(item.id)) cls = 'is-hidden';
      else if (answerId === item.id) cls = 'new-head';
      else if (pathDone.has(item.id)) cls = 'done';
      else if (currentId === item.id) cls = 'active';
      nodes[item.id] = { x: item.x, y: item.y, state: cls };
    });

    return nodes;
  }

  function makeEdges() {
    return tree.edges.filter(function (edge) {
      return !hidden.has(edge.from) && !hidden.has(edge.to);
    }).map(function (edge) {
      return { from: edge.from, to: edge.to, kind: 'fwd' };
    });
  }

  function makePointers(current) {
    const out = [];
    if (!current) return out;
    out.push({ key: 'node', text: 'node = ' + current.value, cls: 'curr', node: current.id });
    if (current.left) {
      out.push({ key: 'leftSize', text: 'size = ' + current.left.size, cls: 'left', node: current.left.id });
    }
    return out;
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current ? opts.current.id : null, opts.answer ? opts.answer.id : null),
      edges: makeEdges(),
      pointers: makePointers(opts.current),
      frames: makeFrames(opts.frameMode),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  let node = tree.root;

  push({
    current: tree.root,
    frameMode: 'waiting',
    hud: { label: 'k', value: String(remaining) },
    line: [3, 4],
    explain: '进阶做法假设每个节点维护自己子树的节点数 <code>size</code>（插入 / 删除时沿路径更新）。' +
      '这里预先算出各节点的 size，从根节点 ' + tree.root.value + ' 开始定位第 ' + k + ' 小的元素。'
  });

  while (node) {
    const leftSize = node.left ? node.left.size : 0;
    decisions.push({
      key: 'd' + (dseq++),
      node: node,
      leftSize: leftSize,
      k: remaining
    });

    push({
      current: node,
      frameMode: 'active',
      hud: { label: 'k', value: String(remaining) },
      line: [4, 5, 6],
      explain: '当前节点 ' + node.value + '：左子树有 ' + leftSize +
        ' 个节点，<code>leftSize = ' + leftSize + '</code>，当前 <code>k = ' + remaining + '</code>。'
    });

    if (remaining <= leftSize) {
      pathDone.add(node.id);
      if (node.right) collectSubtree(node.right, hidden);
      node = node.left;

      push({
        current: node,
        frameMode: 'waiting',
        hud: { label: 'k', value: String(remaining) },
        line: [7, 8],
        explain: 'k = ' + remaining + ' ≤ leftSize = ' + leftSize +
          '，目标一定在左子树，右子树被整体排除；进入节点 ' + node.value + '。'
      });
      continue;
    }

    if (remaining === leftSize + 1) {
      answer = node;
      push({
        current: null,
        answer: node,
        frameMode: 'found',
        hud: { label: '答案', value: String(node.value) },
        line: [9, 10],
        explain: 'k = ' + remaining + '，左子树有 ' + leftSize + ' 个节点，' +
          '当前节点在剩余范围里排第 ' + (leftSize + 1) + ' 个，正好对应原始的第 ' + k +
          ' 小，返回 ' + node.value + '。'
      });
      break;
    }

    const oldK = remaining;
    const skipped = leftSize + 1;
    remaining = oldK - skipped;
    pathDone.add(node.id);
    if (node.left) collectSubtree(node.left, hidden);
    node = node.right;

    push({
      current: node,
      frameMode: 'waiting',
      hud: { label: 'k', value: String(remaining) },
      line: [11, 12, 13],
      explain: 'k = ' + oldK + ' > leftSize + 1 = ' + skipped +
        '，目标不在左子树和当前节点；k 减去 ' + skipped + ' 变成 ' + remaining +
        '，进入右子树节点 ' + (node ? node.value : 'null') + '。'
    });
  }

  states.push({
    nodes: makeNodes(null, answer ? answer.id : null),
    edges: makeEdges(),
    pointers: [],
    frames: [],
    hud: { label: '答案', value: answer ? String(answer.value) : '-1' },
    line: [10],
    explain: answer
      ? '第 ' + k + ' 小的元素是 ' + answer.value + '。整个过程只沿着一条根到叶的路径走，' +
        '每层只做常数次比较，时间复杂度 O(h)。'
      : '没有找到第 ' + k + ' 小的元素，按题意不会发生。'
  });

  return states;
}

function makeInorderCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildInorder(tree, item.k)
  };
}

function makeSizeCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildSize(tree, item.k)
  };
}

export default {
  id: 230,
  slug: 'kth-smallest-element-in-a-bst',
  title: '二叉搜索树中第 K 小的元素',
  englishTitle: 'Kth Smallest Element in a BST',
  difficulty: '中等',
  tags: ['二叉搜索树', '二叉树', '中序遍历', '栈'],
  example: {
    input: 'root = [3,1,4,null,2], k = 1',
    output: '1'
  },
  solutions: [
    {
      id: 'inorder-count',
      num: '01',
      tabLabel: '中序遍历',
      tabSmall: '数到第 k 个',
      title: '中序遍历计数',
      sub: '显式栈模拟中序 / 数到 k 立即返回',
      file: '方法一 / inorder',
      time: 'O(h + k)',
      space: 'O(h)',
      idea: 'BST 的中序遍历结果严格递增。用显式栈模拟中序遍历，每弹出一个节点就把 k 减 1；k 减到 0 时的节点就是第 k 小元素，可以提前结束。',
      speed: 880,
      legend: [
        { kind: 'chip fresh', label: '当前 node' },
        { kind: 'chip ahead', label: '栈中待弹出' },
        { kind: 'chip done', label: '已访问' },
        { kind: 'chip match', label: '第 k 小' }
      ],
      code: CODE_INORDER,
      cases: CASES.map(makeInorderCase)
    },
    {
      id: 'subtree-size',
      num: '02',
      tabLabel: '子树大小',
      tabSmall: '进阶 O(h)',
      title: '子树大小直接定位',
      sub: '维护 size / 每次排除一整片子树的 O(h)',
      file: '方法二 / 进阶',
      time: 'O(h)',
      space: 'O(1)',
      idea: '进阶做法：让每个节点维护自己子树的节点数 size（插入 / 删除时沿路径更新）。查找时比较 k 与左子树大小：k 更小就去左子树；正好排当前节点就返回；否则把 k 减去 leftSize + 1 再去右子树。这样无需逐个遍历。',
      speed: 920,
      legend: [
        { kind: 'chip fresh', label: '当前 node' },
        { kind: 'chip done', label: '已走过的决策点' },
        { kind: 'chip match', label: '第 k 小' },
        { kind: 'chip idle', label: '被排除的子树' }
      ],
      code: CODE_SIZE,
      cases: CASES.map(makeSizeCase)
    }
  ]
};
