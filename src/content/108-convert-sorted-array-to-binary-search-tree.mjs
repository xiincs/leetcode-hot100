const CASES = [
  { label: '示例 1', nums: [-10, -3, 0, 5, 9], output: '[0,-3,9,-10,null,5]' },
  { label: '示例 2', nums: [1, 3], output: '[3,1]' },
  { label: '单元素', nums: [7], output: '[7]' },
  { label: '偶数长度', nums: [-10, -3, 0, 5, 9, 12], output: '[5,-3,12,-10,0,9]' }
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    public TreeNode sortedArrayToBST(int[] nums) {',
  '        return build(nums, 0, nums.length - 1);',
  '    }',
  '',
  '    private TreeNode build(int[] nums, int lo, int hi) {',
  '        if (lo > hi) {',
  '            return null;',
  '        }',
  '        int mid = (lo + hi + 1) / 2;',
  '        TreeNode node = new TreeNode(nums[mid]);',
  '        node.left = build(nums, lo, mid - 1);',
  '        node.right = build(nums, mid + 1, hi);',
  '        return node;',
  '    }',
  '}'
];

const CODE_ITERATIVE = [
  'class Solution {',
  '    private static class Task {',
  '        TreeNode node;',
  '        int lo;',
  '        int hi;',
  '',
  '        Task(TreeNode node, int lo, int hi) {',
  '            this.node = node;',
  '            this.lo = lo;',
  '            this.hi = hi;',
  '        }',
  '    }',
  '',
  '    public TreeNode sortedArrayToBST(int[] nums) {',
  '        int n = nums.length;',
  '        if (n == 0) {',
  '            return null;',
  '        }',
  '        TreeNode root = new TreeNode(nums[n / 2]);',
  '        Deque<Task> stack = new ArrayDeque<>();',
  '        stack.push(new Task(root, 0, n - 1));',
  '        while (!stack.isEmpty()) {',
  '            Task task = stack.pop();',
  '            int mid = (task.lo + task.hi + 1) / 2;',
  '            if (task.lo < mid) {',
  '                task.node.left = new TreeNode(nums[(task.lo + mid) / 2]);',
  '                stack.push(new Task(task.node.left, task.lo, mid - 1));',
  '            }',
  '            if (mid < task.hi) {',
  '                task.node.right = new TreeNode(nums[(mid + task.hi + 2) / 2]);',
  '                stack.push(new Task(task.node.right, mid + 1, task.hi));',
  '            }',
  '        }',
  '        return root;',
  '    }',
  '}'
];

function inputText(item) {
  return 'nums = [' + item.nums.join(',') + ']';
}

/* ───────────────── 构建最终的平衡 BST 与布局 ───────────────── */

function prepare(nums) {
  if (!nums.length) {
    return { root: null, nodes: [], byIndex: new Map(), edges: [] };
  }

  function build(lo, hi) {
    if (lo > hi) return null;
    const mid = Math.floor((lo + hi + 1) / 2);
    const node = {
      id: 'n' + mid,
      index: mid,
      value: nums[mid],
      left: null,
      right: null,
      depth: 0,
      x: 50,
      y: 50
    };
    node.left = build(lo, mid - 1);
    node.right = build(mid + 1, hi);
    return node;
  }

  const root = build(0, nums.length - 1);

  const nodes = [];
  (function walk(node) {
    if (!node) return;
    walk(node.left);
    nodes.push(node);
    walk(node.right);
  })(root);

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

  nodes.forEach(function (node, index) {
    node.x = nodes.length === 1
      ? 50
      : ((index + 1) / (nodes.length + 1)) * 100;
  });

  const edges = [];
  nodes.forEach(function (node) {
    if (node.left) edges.push({ from: node.id, to: node.left.id });
    if (node.right) edges.push({ from: node.id, to: node.right.id });
  });

  const byIndex = new Map();
  nodes.forEach(function (node) { byIndex.set(node.index, node); });

  return { root: root, nodes: nodes, byIndex: byIndex, edges: edges };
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

function serialize(root) {
  if (!root) return '[]';
  const out = [];
  const queue = [root];
  while (queue.length) {
    const node = queue.shift();
    if (!node) {
      out.push(null);
      continue;
    }
    out.push(node.value);
    queue.push(node.left || null);
    queue.push(node.right || null);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return '[' + out.map(function (value) {
    return value == null ? 'null' : value;
  }).join(',') + ']';
}

/* ───────────────── 方法一：递归分治 ───────────────── */

function buildRecursive(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '结果', value: 'null' },
      line: [7, 8],
      explain: 'nums 为空，区间 [0, -1] 满足 lo > hi，直接返回 null。'
    }];
  }

  const states = [];
  const created = new Set();
  const done = new Set();
  const stack = [];
  const builtEdges = new Set();
  const total = tree.nodes.length;
  let frameSeq = 0;

  function makeNodes(currentId) {
    const onStack = new Set(stack.map(function (frame) {
      return frame.nodeId || null;
    }).filter(Boolean));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls;
      if (!created.has(node.id)) {
        cls = 'is-hidden';
      } else {
        cls = 'idle';
        if (done.has(node.id)) cls = 'done';
        if (onStack.has(node.id)) cls = 'ahead';
        if (currentId === node.id) {
          cls = done.has(node.id) ? 'done active' : 'active';
        }
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames() {
    return stack.map(function (frame) {
      return {
        key: frame.key,
        name: 'build(' + frame.lo + ', ' + frame.hi + ')',
        sub: frame.sub,
        status: frame.status
      };
    });
  }

  function makeEdges() {
    return tree.edges.filter(function (edge) {
      return builtEdges.has(edge.from + '>' + edge.to);
    }).map(function (edge) {
      return { from: edge.from, to: edge.to, kind: 'built' };
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current),
      edges: makeEdges(),
      pointers: [],
      frames: makeFrames(),
      hud: { label: '已创建节点', value: created.size + ' / ' + total },
      line: opts.line,
      explain: opts.explain
    });
  }

  function dfs(lo, hi, via, parent) {
    const frame = {
      key: 'c' + (frameSeq++),
      lo: lo,
      hi: hi,
      nodeId: null,
      sub: '待处理',
      status: 'active'
    };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    if (!via) {
      push({
        current: null,
        line: [3],
        explain: '调用 <code>build(nums, 0, ' + (total - 1) +
          ')</code>：每次取有序区间的中点作为根，左右子树的节点数最多相差 1，因此一定平衡。'
      });
    } else {
      push({
        current: null,
        line: via === 'left' ? [12] : [13],
        explain: '递归处理' + (via === 'left' ? '左' : '右') + '子树区间 <code>[' + lo + ', ' +
          hi + ']</code>。'
      });
    }

    if (lo > hi) {
      frame.sub = '空区间';
      frame.status = 'returned';
      push({
        current: null,
        line: [7, 8],
        explain: '<code>lo > hi</code>，区间为空，返回 null。'
      });
      stack.pop();
      return null;
    }

    const mid = Math.floor((lo + hi + 1) / 2);
    const node = tree.byIndex.get(mid);
    created.add(node.id);
    if (parent) builtEdges.add(parent.id + '>' + node.id);
    frame.nodeId = node.id;
    frame.sub = 'mid = ' + mid;

    push({
      current: node.id,
      line: [10, 11],
      explain: '取偏右中点 <code>mid = (' + lo + ' + ' + hi + ' + 1) / 2 = ' + mid +
        '</code>，创建节点 <code>new TreeNode(nums[' + mid + ']) = ' + node.value + '</code>。'
    });

    frame.status = 'active';
    dfs(lo, mid - 1, 'left', node);
    frame.status = 'active';
    dfs(mid + 1, hi, 'right', node);

    done.add(node.id);
    frame.sub = '返回 ' + node.value;
    frame.status = 'returned';
    push({
      current: node.id,
      line: [14],
      explain: '节点 ' + node.value + ' 的左右子树都构建完成，返回该节点。'
    });
    stack.pop();
    return node;
  }

  dfs(0, total - 1, null, null);

  states.push({
    nodes: makeNodes(null),
    edges: makeEdges(),
    pointers: [],
    frames: [],
    hud: { label: '完成', value: '已构建平衡 BST' },
    line: [3],
    explain: '所有节点创建完毕，得到的平衡二叉搜索树为 <code>' + serialize(tree.root) + '</code>。'
  });

  return states;
}

/* ───────────────── 方法二：显式栈迭代 ───────────────── */

function buildIterative(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '结果', value: 'null' },
      line: [16, 17],
      explain: 'nums 为空，直接返回 null。'
    }];
  }

  const states = [];
  const created = new Set();
  const done = new Set();
  const stack = [];
  const builtEdges = new Set();
  const total = tree.nodes.length;
  let seq = 0;

  function pendingNodes() {
    const set = new Set();
    stack.forEach(function (task) { set.add(task.node.id); });
    return set;
  }

  function makeNodes(currentId) {
    const pending = pendingNodes();
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls;
      if (!created.has(node.id)) {
        cls = 'is-hidden';
      } else {
        cls = 'idle';
        if (done.has(node.id)) cls = 'done';
        if (pending.has(node.id)) cls = 'ahead';
        if (currentId === node.id) {
          cls = done.has(node.id) ? 'done active' : 'active';
        }
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames() {
    return stack.map(function (task, index) {
      return {
        key: task.key,
        name: '[' + task.lo + ', ' + task.hi + ']',
        sub: 'mid = ' + Math.floor((task.lo + task.hi + 1) / 2),
        status: index === stack.length - 1 ? 'active' : 'waiting'
      };
    });
  }

  function makeEdges() {
    return tree.edges.filter(function (edge) {
      return builtEdges.has(edge.from + '>' + edge.to);
    }).map(function (edge) {
      return { from: edge.from, to: edge.to, kind: 'built' };
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current),
      edges: makeEdges(),
      pointers: [],
      frames: makeFrames(),
      hud: { label: '已创建节点', value: created.size + ' / ' + total },
      line: opts.line,
      explain: opts.explain
    });
  }

  const rootMid = Math.floor((0 + (total - 1) + 1) / 2);
  const rootNode = tree.byIndex.get(rootMid);
  created.add(rootNode.id);
  stack.push({ key: 't' + (seq++), node: rootNode, lo: 0, hi: total - 1 });

  push({
    current: rootNode.id,
    line: [15, 19, 20, 21],
    explain: '先创建根节点：<code>mid = ' + rootMid + '</code>，根为 <code>nums[' + rootMid +
      '] = ' + rootNode.value + '</code>，并把整段区间 [0, ' + (total - 1) + '] 作为任务入栈。'
  });

  while (stack.length) {
    const task = stack.pop();
    const node = task.node;
    const mid = Math.floor((task.lo + task.hi + 1) / 2);

    push({
      current: node.id,
      line: [23, 24],
      explain: '弹出任务：区间 <code>[' + task.lo + ', ' + task.hi + ']</code>，<code>mid = ' +
        mid + '</code>，当前节点 ' + node.value + ' 已就位。'
    });

    const hasLeft = task.lo < mid;
    const hasRight = mid < task.hi;
    const lines = [];
    const childTexts = [];

    if (hasLeft) {
      const leftIndex = Math.floor((task.lo + mid) / 2);
      const leftNode = tree.byIndex.get(leftIndex);
      created.add(leftNode.id);
      builtEdges.add(node.id + '>' + leftNode.id);
      stack.push({ key: 't' + (seq++), node: leftNode, lo: task.lo, hi: mid - 1 });
      lines.push(25, 26, 27);
      childTexts.push('左孩子 ' + leftNode.value + '（区间 [' + task.lo + ', ' + (mid - 1) + ']）');
    }

    if (hasRight) {
      const rightIndex = Math.floor((mid + task.hi + 2) / 2);
      const rightNode = tree.byIndex.get(rightIndex);
      created.add(rightNode.id);
      builtEdges.add(node.id + '>' + rightNode.id);
      stack.push({ key: 't' + (seq++), node: rightNode, lo: mid + 1, hi: task.hi });
      lines.push(29, 30, 31);
      childTexts.push('右孩子 ' + rightNode.value + '（区间 [' + (mid + 1) + ', ' + task.hi + ']）');
    }

    done.add(node.id);

    if (!childTexts.length) {
      push({
        current: node.id,
        line: [25, 29],
        explain: '区间 [' + task.lo + ', ' + task.hi + '] 只有一个元素，节点 ' + node.value +
          ' 没有孩子，任务结束。'
      });
    } else {
      push({
        current: node.id,
        line: lines,
        explain: '为节点 ' + node.value + ' 创建 ' + childTexts.join('、') +
          '，并把对应子区间的任务压栈。'
      });
    }
  }

  states.push({
    nodes: makeNodes(null),
    edges: makeEdges(),
    pointers: [],
    frames: [],
    hud: { label: '完成', value: '已构建平衡 BST' },
    line: [34],
    explain: '栈为空，所有区间处理完毕，得到的平衡二叉搜索树为 <code>' +
      serialize(tree.root) + '</code>。'
  });

  return states;
}

function makeRecursiveCase(item) {
  const tree = prepare(item.nums);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildRecursive(tree)
  };
}

function makeIterativeCase(item) {
  const tree = prepare(item.nums);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildIterative(tree)
  };
}

export default {
  id: 108,
  slug: 'convert-sorted-array-to-binary-search-tree',
  title: '将有序数组转换为二叉搜索树',
  englishTitle: 'Convert Sorted Array to Binary Search Tree',
  difficulty: '简单',
  tags: ['数组', '二叉树', '二叉搜索树', '分治'],
  example: {
    input: 'nums = [-10,-3,0,5,9]',
    output: '[0,-3,9,-10,null,5]'
  },
  solutions: [
    {
      id: 'recursive-mid',
      num: '01',
      tabLabel: '递归分治',
      tabSmall: '取中点',
      title: '递归取中点构建平衡 BST',
      sub: 'mid 作为根 / 左右区间递归',
      file: '方法一 / recursion',
      time: 'O(n)',
      space: 'O(log n)',
      idea: '有序数组的中点是根，能保证左右子树节点数最多相差 1；对左右两个子区间递归执行同样的步骤。本例取偏右中点，结果与示例一致。',
      speed: 900,
      legend: [
        { kind: 'built', label: '新建立的父子边' },
        { kind: 'chip fresh', label: '当前节点' },
        { kind: 'chip ahead', label: '递归栈中' },
        { kind: 'chip done', label: '已完成子树' }
      ],
      code: CODE_RECURSIVE,
      cases: CASES.map(makeRecursiveCase)
    },
    {
      id: 'iterative-stack',
      num: '02',
      tabLabel: '迭代栈',
      tabSmall: '任务区间',
      title: '显式栈处理区间任务',
      sub: '弹出 [lo, hi] / 创建孩子并入栈',
      file: '方法二 / stack',
      time: 'O(n)',
      space: 'O(n)',
      idea: '把 (节点, lo, hi) 作为任务压栈；弹出任务后计算 mid，创建左右孩子，并把对应子区间的任务入栈，直到栈为空。',
      speed: 930,
      legend: [
        { kind: 'built', label: '新建立的父子边' },
        { kind: 'chip fresh', label: '当前节点' },
        { kind: 'chip ahead', label: '栈中待处理' },
        { kind: 'chip done', label: '已完成节点' }
      ],
      code: CODE_ITERATIVE,
      cases: CASES.map(makeIterativeCase)
    }
  ]
};
