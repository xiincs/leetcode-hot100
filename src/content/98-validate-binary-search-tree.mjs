const CASES = [
  { label: '示例 1', values: [2, 1, 3], output: 'true' },
  { label: '示例 2', values: [5, 1, 4, null, null, 3, 6], output: 'false' },
  { label: '局部合法但全局越界', values: [5, 4, 6, null, null, 3, 7], output: 'false' },
  { label: '合法多层', values: [8, 4, 12, 2, 6, 10, 14], output: 'true' }
];

const CODE_BOUNDS = [
  'class Solution {',
  '    public boolean isValidBST(TreeNode root) {',
  '        return check(root, Long.MIN_VALUE, Long.MAX_VALUE);',
  '    }',
  '',
  '    private boolean check(TreeNode node, long lower, long upper) {',
  '        if (node == null) {',
  '            return true;',
  '        }',
  '        if (node.val <= lower || node.val >= upper) {',
  '            return false;',
  '        }',
  '        return check(node.left, lower, node.val)',
  '            && check(node.right, node.val, upper);',
  '    }',
  '}'
];

const CODE_INORDER = [
  'class Solution {',
  '    public boolean isValidBST(TreeNode root) {',
  '        Deque<TreeNode> stack = new ArrayDeque<>();',
  '        TreeNode node = root;',
  '        Long prev = null;',
  '',
  '        while (!stack.isEmpty() || node != null) {',
  '            while (node != null) {',
  '                stack.push(node);',
  '                node = node.left;',
  '            }',
  '            node = stack.pop();',
  '            if (prev != null && node.val <= prev) {',
  '                return false;',
  '            }',
  '            prev = (long) node.val;',
  '            node = node.right;',
  '        }',
  '        return true;',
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

/* ───────────────── 解法一：递归传递上下界 ───────────────── */

function buildBounds(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '结果', value: 'true' },
      line: [3, 7, 8],
      explain: 'root 为 null，<code>check(null)</code> 直接返回 true，空树是合法的 BST。'
    }];
  }

  const states = [];
  const done = new Set();
  const bad = new Set();
  const stack = [];
  let seq = 0;
  let result = true;
  let finalLine = [3];
  let badInfo = null;
  let badEdge = null;

  function boundsText(lower, upper) {
    return '(' + (lower == null ? '-∞' : lower) + ', ' + (upper == null ? '+∞' : upper) + ')';
  }

  function makeFrames() {
    return stack.map(function (frame) {
      return {
        key: frame.key,
        name: 'check(' + frame.node.value + ')',
        sub: frame.sub || boundsText(frame.lower, frame.upper),
        status: frame.status
      };
    });
  }

  function makeNodes(currentId) {
    const onStack = new Set(stack.map(function (frame) { return frame.node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (done.has(node.id)) cls = 'done';
      if (onStack.has(node.id)) cls = 'ahead';
      if (bad.has(node.id)) cls = 'new-head';
      if (currentId === node.id) {
        cls = bad.has(node.id) ? 'new-head' : (done.has(node.id) ? 'done active' : 'active');
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeEdges() {
    return tree.edges.map(function (edge) {
      const isBad = badEdge && badEdge.from === edge.from && badEdge.to === edge.to;
      return { from: edge.from, to: edge.to, kind: isBad ? 'rev' : 'fwd' };
    });
  }

  function makePointers(currentId) {
    if (currentId == null) return [];
    const node = tree.nodes.find(function (item) { return item.id === currentId; });
    return [{ key: 'node', text: 'node = ' + node.value, cls: 'curr', node: node.id }];
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current),
      edges: makeEdges(),
      pointers: makePointers(opts.current),
      frames: makeFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  function dfs(node, lower, upper, via, parent) {
    const frame = {
      key: 'c' + (seq++),
      node: node,
      lower: lower,
      upper: upper,
      status: 'active',
      sub: null
    };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    const entryLine = via === 'root' ? [3] : (via === 'left' ? [13] : [14]);
    let entryExplain;
    if (via === 'root') {
      entryExplain = '从根节点 ' + node.value + ' 开始检查，初始区间是 <code>(-∞, +∞)</code>，' +
        '根节点不受任何祖先约束。';
    } else if (via === 'left') {
      entryExplain = '递归进入左孩子 ' + node.value + '：上界收紧为父节点值 ' + upper +
        '，允许区间为 <code>' + boundsText(lower, upper) + '</code>。';
    } else {
      entryExplain = '左子树检查已通过，递归进入右孩子 ' + node.value + '：下界收紧为父节点值 ' +
        lower + '，允许区间为 <code>' + boundsText(lower, upper) + '</code>。';
    }

    push({
      current: node.id,
      line: entryLine,
      hud: { label: '当前区间', value: boundsText(lower, upper) },
      explain: entryExplain
    });

    const belowLower = lower != null && node.value <= lower;
    const aboveUpper = upper != null && node.value >= upper;

    if (belowLower || aboveUpper) {
      bad.add(node.id);
      result = false;
      finalLine = [10, 11];
      badInfo = {
        node: node,
        lower: lower,
        upper: upper,
        side: belowLower ? 'lower' : 'upper'
      };
      if (parent) badEdge = { from: parent.id, to: node.id };

      frame.sub = '返回 false';
      frame.status = 'returned';
      push({
        current: node.id,
        line: [10, 11],
        hud: { label: '判定', value: 'false' },
        explain: '节点值 <code>' + node.value + '</code> ' +
          (belowLower ? '≤ 下界 ' + lower : '≥ 上界 ' + upper) +
          '，不在允许区间 <code>' + boundsText(lower, upper) + '</code> 内，<code>check(' +
          node.value + ')</code> 返回 false。'
      });
      stack.pop();
      return false;
    }

    push({
      current: node.id,
      line: [10],
      hud: { label: '区间检查', value: node.value + ' ∈ ' + boundsText(lower, upper) },
      explain: '<code>node.val = ' + node.value + '</code> 严格落在 <code>' +
        boundsText(lower, upper) + '</code> 内，当前节点合法，继续检查左右子树。'
    });

    const hasLeft = !!node.left;
    const hasRight = !!node.right;

    if (!hasLeft && !hasRight) {
      done.add(node.id);
      frame.sub = '返回 true';
      frame.status = 'returned';
      push({
        current: node.id,
        line: [7, 8, 13, 14],
        hud: { label: '判定', value: 'true' },
        explain: '节点 ' + node.value + ' 没有孩子：<code>check(null)</code> 对左右两个空子树都返回 true，' +
          '本层返回 true。'
      });
      stack.pop();
      return true;
    }

    if (hasLeft) {
      const leftOk = dfs(node.left, lower, node.value, 'left', node);
      frame.status = 'active';
      frame.sub = null;

      if (!leftOk) {
        finalLine = [13, 14];
        frame.sub = '返回 false';
        frame.status = 'returned';
        push({
          current: node.id,
          line: [13, 14],
          hud: { label: '判定', value: 'false' },
          explain: '左子树 <code>check(' + node.left.value + ')</code> 返回 false，' +
            '<code>&amp;&amp;</code> 短路，不再检查右子树，<code>check(' + node.value +
            ')</code> 也返回 false。'
        });
        stack.pop();
        return false;
      }
    } else {
      push({
        current: node.id,
        line: [7, 8, 13],
        hud: { label: '空子树', value: '返回 true' },
        explain: '节点 ' + node.value + ' 没有左孩子，<code>check(null)</code> 返回 true；接着检查右子树。'
      });
    }

    if (hasRight) {
      const rightOk = dfs(node.right, node.value, upper, 'right', node);
      frame.status = 'active';
      frame.sub = null;

      if (!rightOk) {
        finalLine = [14];
        frame.sub = '返回 false';
        frame.status = 'returned';
        push({
          current: node.id,
          line: [14],
          hud: { label: '判定', value: 'false' },
          explain: '右子树 <code>check(' + node.right.value + ')</code> 返回 false，' +
            '<code>check(' + node.value + ')</code> 返回 false。'
        });
        stack.pop();
        return false;
      }
    } else {
      done.add(node.id);
      frame.sub = '返回 true';
      frame.status = 'returned';
      push({
        current: node.id,
        line: [7, 8, 14],
        hud: { label: '判定', value: 'true' },
        explain: '节点 ' + node.value + ' 没有右孩子，<code>check(null)</code> 返回 true；' +
          '左右子树都通过，本层返回 true。'
      });
      stack.pop();
      return true;
    }

    done.add(node.id);
    frame.sub = '返回 true';
    frame.status = 'returned';
    push({
      current: node.id,
      line: [13, 14],
      hud: { label: '判定', value: 'true' },
      explain: '节点 ' + node.value + ' 的左右子树都满足各自区间，整棵子树检查通过，返回 true。'
    });
    stack.pop();
    return true;
  }

  result = dfs(tree.root, null, null, 'root', null);

  let finalExplain;
  if (result) {
    finalExplain = '所有节点都落在各自允许的区间内，整棵树是有效的二叉搜索树，返回 true。';
  } else {
    const relation = badInfo.side === 'lower'
      ? '≤ 下界 ' + badInfo.lower
      : '≥ 上界 ' + badInfo.upper;
    finalExplain = '节点 ' + badInfo.node.value + ' ' + relation + '，不满足区间 <code>' +
      boundsText(badInfo.lower, badInfo.upper) + '</code>，整棵树不是有效的 BST，返回 false。';
  }

  states.push({
    nodes: makeNodes(null),
    edges: makeEdges(),
    pointers: [],
    frames: [],
    hud: { label: '结果', value: result ? 'true' : 'false' },
    line: result ? [3] : finalLine,
    explain: finalExplain
  });

  return states;
}

/* ───────────────── 解法二：中序遍历检查严格递增 ───────────────── */

function buildInorder(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '结果', value: 'true' },
      line: [3, 4, 7, 19],
      explain: 'root 为 null，外层循环条件不成立，直接返回 true，空树是合法的 BST。'
    }];
  }

  const states = [];
  const done = new Set();
  const stack = [];
  let seq = 0;
  let node = tree.root;
  let prev = null;
  let focus = tree.root;
  let result = true;
  let badNode = null;
  let finalLine = [19];

  function pendingSet() {
    return new Set(stack.map(function (item) { return item.node.id; }));
  }

  function makeNodes(currentId, badId) {
    const pending = pendingSet();
    const nodes = {};

    tree.nodes.forEach(function (item) {
      let cls = 'idle';
      if (done.has(item.id)) cls = 'done';
      if (pending.has(item.id)) cls = 'ahead';
      if (badId === item.id) cls = 'new-head';
      else if (currentId === item.id) {
        cls = done.has(item.id) ? 'done active' : 'active';
      }
      nodes[item.id] = { x: item.x, y: item.y, state: cls };
    });

    return nodes;
  }

  function makeFinalNodes(badId) {
    const nodes = {};
    tree.nodes.forEach(function (item) {
      let cls = done.has(item.id) ? 'done' : 'idle';
      if (badId === item.id) cls = 'new-head';
      nodes[item.id] = { x: item.x, y: item.y, state: cls };
    });
    return nodes;
  }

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

  function makePointers(current, prevNode) {
    const out = [];
    if (current) out.push({ key: 'node', text: 'node = ' + current.value, cls: 'curr', node: current.id });
    if (prevNode) out.push({ key: 'prev', text: 'prev = ' + prevNode.value, cls: 'prev', node: prevNode.id });
    return out;
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.current ? opts.current.id : null, opts.badId || null),
      edges: tree.edges.map(function (edge) {
        return { from: edge.from, to: edge.to, kind: 'fwd' };
      }),
      pointers: makePointers(opts.current, opts.prev),
      frames: makeFrames(opts.highlightTop),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  push({
    current: tree.root,
    prev: null,
    highlightTop: false,
    hud: { label: 'prev', value: 'null' },
    line: [3, 4, 5],
    explain: '初始化：<code>stack</code> 为空，<code>node = root</code>，<code>prev = null</code>。' +
      '中序遍历必须按严格递增的顺序访问节点。'
  });

  while (stack.length || node) {
    while (node) {
      const pushed = node;
      stack.push({ key: 's' + (seq++), node: pushed });
      node = node.left;
      focus = node;

      push({
        current: focus,
        prev: prev,
        highlightTop: true,
        hud: { label: '压栈', value: pushed.value + ' · 栈深 ' + stack.length },
        line: [8, 9, 10],
        explain: '把 <code>' + pushed.value + '</code> 压入栈，然后沿左指针走到 ' +
          (node ? '节点 ' + node.value + '。' : 'null，内层循环结束，准备弹出栈顶。')
      });
    }

    const popped = stack.pop().node;
    focus = popped;
    push({
      current: popped,
      prev: prev,
      highlightTop: false,
      hud: { label: '出栈', value: popped.value + ' · 栈深 ' + stack.length },
      line: [12],
      explain: '左链已经走到底，弹出栈顶 <code>' + popped.value + '</code>，' +
        '它是当前中序遍历访问到的节点。'
    });

    if (prev != null && popped.value <= prev.value) {
      result = false;
      badNode = popped;
      finalLine = [13, 14];
      push({
        current: popped,
        badId: popped.id,
        prev: prev,
        highlightTop: false,
        hud: { label: '比较', value: popped.value + ' ≤ ' + prev.value },
        line: [13, 14],
        explain: '中序序列必须严格递增，但当前值 <code>' + popped.value +
          '</code> 不大于前驱 <code>' + prev.value + '</code>，' +
          '<code>node.val &lt;= prev</code> 成立，返回 false。'
      });
      break;
    }

    if (prev != null) {
      push({
        current: popped,
        prev: prev,
        highlightTop: false,
        hud: { label: '比较', value: popped.value + ' > ' + prev.value },
        line: [13],
        explain: '当前值 <code>' + popped.value + '</code> 大于前驱 <code>' + prev.value +
          '</code>，严格递增成立，继续中序遍历。'
      });
    }

    prev = popped;
    done.add(popped.id);
    node = popped.right;
    focus = node;

    push({
      current: focus,
      prev: prev,
      highlightTop: false,
      hud: { label: 'prev', value: String(prev.value) },
      line: [16, 17],
      explain: '记录 <code>prev = ' + prev.value + '</code>，然后转向右孩子 ' +
        (node ? node.value : 'null') + '，继续中序遍历。'
    });
  }

  states.push({
    nodes: makeFinalNodes(badNode ? badNode.id : null),
    edges: tree.edges.map(function (edge) {
      return { from: edge.from, to: edge.to, kind: 'fwd' };
    }),
    pointers: [],
    frames: [],
    hud: { label: '结果', value: result ? 'true' : 'false' },
    line: result ? [19] : finalLine,
    explain: result
      ? '栈为空且 node 为 null，所有节点访问完毕，中序序列严格递增，返回 true。'
      : '节点 ' + badNode.value + ' 破坏了中序遍历的严格递增性，' +
        '整棵树不是有效的 BST，返回 false。'
  });

  return states;
}

function makeBoundsCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildBounds(tree)
  };
}

function makeInorderCase(item) {
  const tree = prepare(item.values);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildInorder(tree)
  };
}

export default {
  id: 98,
  slug: 'validate-binary-search-tree',
  title: '验证二叉搜索树',
  englishTitle: 'Validate Binary Search Tree',
  difficulty: '中等',
  tags: ['二叉树', '二叉搜索树', '深度优先搜索', '递归'],
  example: {
    input: 'root = [2,1,3]',
    output: 'true'
  },
  solutions: [
    {
      id: 'bounds-recursion',
      num: '01',
      tabLabel: '上下界递归',
      tabSmall: 'min / max',
      title: '递归传递上下界',
      sub: '区间逐层收紧 / 空节点返回 true',
      file: '方法一 / recursion',
      time: 'O(n)',
      space: 'O(h)',
      idea: '每个节点都携带允许区间 (lower, upper)：根为 (-∞, +∞)，左孩子继承 (lower, node.val)，右孩子继承 (node.val, upper)。只要 node.val 越出区间就返回 false；只和父节点比较是不够的。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '当前检查节点' },
        { kind: 'chip ahead', label: '递归路径' },
        { kind: 'chip done', label: '区间检查通过' },
        { kind: 'chip match', label: '越界节点' },
        { kind: 'rev', label: '越界边' }
      ],
      code: CODE_BOUNDS,
      cases: CASES.map(makeBoundsCase)
    },
    {
      id: 'inorder-stack',
      num: '02',
      tabLabel: '中序遍历',
      tabSmall: '严格递增',
      title: '中序遍历检查严格递增',
      sub: '显式栈模拟中序 / prev 记录前驱',
      file: '方法二 / inorder',
      time: 'O(n)',
      space: 'O(h)',
      idea: '二叉搜索树的中序遍历结果必须严格递增。用显式栈模拟中序遍历，记录上一个访问的节点 prev；一旦当前值不大于 prev，立即返回 false。',
      speed: 920,
      legend: [
        { kind: 'chip fresh', label: '当前 node' },
        { kind: 'chip ahead', label: '栈中待弹出' },
        { kind: 'chip done', label: '已中序访问' },
        { kind: 'chip match', label: '违反递增' }
      ],
      code: CODE_INORDER,
      cases: CASES.map(makeInorderCase)
    }
  ]
};
