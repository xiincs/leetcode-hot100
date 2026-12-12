const CASES = [
  { label: '示例 1', values: [1, null, 2, 3], output: '[1,3,2]' },
  { label: '示例 2', values: [], output: '[]' },
  { label: '示例 3', values: [1], output: '[1]' },
  { label: '满二叉树', values: [4, 2, 6, 1, 3, 5, 7], output: '[1,2,3,4,5,6,7]' }
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    private List<Integer> res = new ArrayList<>();',
  '',
  '    public List<Integer> inorderTraversal(TreeNode root) {',
  '        dfs(root);',
  '        return res;',
  '    }',
  '',
  '    private void dfs(TreeNode node) {',
  '        if (node == null) {',
  '            return;',
  '        }',
  '        dfs(node.left);',
  '        res.add(node.val);',
  '        dfs(node.right);',
  '    }',
  '}'
];

const CODE_ITERATIVE = [
  'class Solution {',
  '    public List<Integer> inorderTraversal(TreeNode root) {',
  '        List<Integer> res = new ArrayList<>();',
  '        Deque<TreeNode> stack = new ArrayDeque<>();',
  '        TreeNode curr = root;',
  '',
  '        while (curr != null || !stack.isEmpty()) {',
  '            while (curr != null) {',
  '                stack.push(curr);',
  '                curr = curr.left;',
  '            }',
  '            curr = stack.pop();',
  '            res.add(curr.val);',
  '            curr = curr.right;',
  '        }',
  '        return res;',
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
      phase: '左子树'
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

function resultText(res) {
  return res.length ? '[' + res.join(',') + ']' : '[]';
}

/* ───────────────── 解法一：递归 ───────────────── */

function buildRecursive(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '遍历结果', value: '[]' },
      line: [5, 10, 11],
      explain: 'root 为 null，<code>dfs(root)</code> 触发边界检查后立即返回，中序遍历结果为空数组。'
    }];
  }

  const states = [];
  const res = [];
  const visited = new Set();
  const traversed = new Set();
  const path = [];

  function makeNodes(currentId) {
    const onPath = new Set(path.map(function (node) { return node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (visited.has(node.id)) cls = 'done';
      else if (onPath.has(node.id)) cls = 'ahead';
      if (currentId === node.id) {
        cls = visited.has(node.id) ? 'done active' : 'active';
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames(returningId) {
    return path.map(function (node, index) {
      const last = index === path.length - 1;
      let status = last ? 'active' : 'waiting';
      let sub = node.phase || '左子树';
      if (last && returningId === node.id) {
        status = 'returned';
        sub = '返回';
      }
      return {
        key: node.id,
        name: 'dfs(' + node.value + ')',
        sub: sub,
        status: status
      };
    });
  }

  function push(currentId, line, explain, returningId) {
    states.push({
      nodes: makeNodes(currentId),
      edges: edgesFor(tree, traversed),
      pointers: [],
      frames: makeFrames(returningId),
      hud: { label: '遍历结果', value: resultText(res) },
      line: line,
      explain: explain
    });
  }

  function dfs(node) {
    path.push(node);
    node.phase = '左子树';
    const parent = path.length > 1 ? path[path.length - 2] : null;

    if (!parent) {
      push(
        node.id,
        [5],
        '调用 <code>dfs(root)</code>，从根节点 ' + node.value + ' 开始；中序遍历先递归左子树。'
      );
    } else {
      const isLeft = parent.left === node;
      traversed.add(edgeKey(parent.id, node.id));
      push(
        node.id,
        isLeft ? [13] : [15],
        '<code>dfs(' + parent.value + ')</code> ' +
          (isLeft ? '向左递归，进入' : '访问完自己后向右递归，进入') +
          ' <code>dfs(' + node.value + ')</code>；仍然先处理它的左子树。'
      );
    }

    if (!node.left) {
      push(
        node.id,
        [10, 11, 13],
        '节点 ' + node.value + ' 没有左孩子，<code>dfs(node.left)</code> 传入 null，触发边界检查后立即返回。'
      );
    } else {
      dfs(node.left);
    }

    visited.add(node.id);
    res.push(node.value);
    node.phase = '访问';
    push(
      node.id,
      [14],
      '左子树处理完毕，访问节点 ' + node.value + '：<code>res.add(' + node.value + ')</code>，结果变为 ' + resultText(res) + '。'
    );

    if (!node.right) {
      push(
        node.id,
        [15, 16],
        '节点 ' + node.value + ' 没有右孩子，<code>dfs(' + node.value + ')</code> 执行结束并返回上一层。',
        node.id
      );
    } else {
      node.phase = '右子树';
      dfs(node.right);
    }

    path.pop();
  }

  dfs(tree.root);

  states.push({
    nodes: makeNodes(null),
    edges: edgesFor(tree, traversed),
    pointers: [],
    frames: [],
    hud: { label: '完成', value: resultText(res) },
    line: [6],
    explain: '所有递归调用返回，中序遍历完成，返回 <code>res = ' + resultText(res) + '</code>。'
  });

  return states;
}

/* ───────────────── 解法二：显式栈迭代 ───────────────── */

function buildIterative(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [{
        key: 'curr',
        text: 'curr = null',
        cls: 'curr',
        node: null,
        unboundX: 50,
        yPct: 50,
        placement: 'below'
      }],
      frames: [],
      hud: { label: '完成', value: '[]' },
      line: [7, 16],
      explain: 'root 为 null 且栈为空，外层 while 条件不成立，直接返回空数组。'
    }];
  }

  const states = [];
  const res = [];
  const visited = new Set();
  const traversed = new Set();
  const stack = [];
  let curr = tree.root;

  function makeNodes(currentId) {
    const inStack = new Set(stack.map(function (node) { return node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (visited.has(node.id)) cls = 'done';
      else if (inStack.has(node.id)) cls = 'ahead';
      if (currentId === node.id) {
        cls = visited.has(node.id) ? 'done active' : 'active';
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames() {
    return stack.map(function (node, index) {
      const top = index === stack.length - 1;
      return {
        key: node.id,
        name: String(node.value),
        sub: top ? '栈顶' : '栈',
        status: top ? 'active' : 'waiting'
      };
    });
  }

  function currPointer(node) {
    if (!node) {
      return {
        key: 'curr',
        text: 'curr = null',
        cls: 'curr',
        node: null,
        unboundX: 93,
        yPct: 50
      };
    }
    return {
      key: 'curr',
      text: 'curr = ' + node.value,
      cls: 'curr',
      node: node.id
    };
  }

  function push(pointNode, line, explain) {
    states.push({
      nodes: makeNodes(pointNode ? pointNode.id : null),
      edges: edgesFor(tree, traversed),
      pointers: [currPointer(pointNode)],
      frames: makeFrames(),
      hud: { label: '栈 / 结果', value: stack.length + ' 个 · ' + resultText(res) },
      line: line,
      explain: explain
    });
  }

  push(
    curr,
    [3, 4, 5],
    '初始化：<code>res</code> 与 <code>stack</code> 为空，<code>curr = root = ' + curr.value + '</code>。'
  );

  while (curr !== null || stack.length) {
    while (curr !== null) {
      const node = curr;
      stack.push(node);

      if (node.left) {
        traversed.add(edgeKey(node.id, node.left.id));
        curr = node.left;
        push(
          curr,
          [8, 9, 10],
          'curr = ' + node.value + ' 不为空：把 ' + node.value + ' 压入栈，再令 <code>curr = curr.left = ' + curr.value + '</code>，继续向左。'
        );
      } else {
        curr = null;
        push(
          null,
          [8, 9, 10],
          'curr = ' + node.value + ' 不为空：把 ' + node.value + ' 压入栈；它的左孩子为空，<code>curr</code> 变为 null，内层 while 结束。'
        );
      }
    }

    const node = stack.pop();
    visited.add(node.id);
    res.push(node.value);
    push(
      node,
      [12, 13],
      'curr 为 null，弹出栈顶节点 ' + node.value + ' 并访问：<code>res.add(' + node.value + ')</code>，结果变为 ' + resultText(res) + '。'
    );

    if (node.right) {
      traversed.add(edgeKey(node.id, node.right.id));
      curr = node.right;
      push(
        curr,
        [14],
        '访问完 ' + node.value + ' 后转向右子树：<code>curr = curr.right = ' + curr.value + '</code>。'
      );
    } else {
      curr = null;
      push(
        null,
        [14],
        '节点 ' + node.value + ' 没有右孩子，<code>curr = null</code>；回到外层 while，继续弹出栈中节点。'
      );
    }
  }

  states.push({
    nodes: makeNodes(null),
    edges: edgesFor(tree, traversed),
    pointers: [currPointer(null)],
    frames: [],
    hud: { label: '完成', value: resultText(res) },
    line: [7, 16],
    explain: '栈为空且 <code>curr == null</code>，外层 while 结束，返回 <code>res = ' + resultText(res) + '</code>。'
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
  id: 94,
  slug: 'binary-tree-inorder-traversal',
  title: '二叉树的中序遍历',
  englishTitle: 'Binary Tree Inorder Traversal',
  difficulty: '简单',
  tags: ['二叉树', '递归', '栈'],
  example: {
    input: 'root = [1,null,2,3]',
    output: '[1,3,2]'
  },
  solutions: [
    {
      id: 'recursive',
      num: '01',
      tabLabel: '递归',
      tabSmall: '中序 DFS',
      title: '递归中序遍历',
      sub: '左 → 根 → 右 / 系统调用栈',
      file: '方法一 / recursion',
      time: 'O(n)',
      space: 'O(n)',
      idea: '按 左子树 → 根 → 右子树 的顺序递归访问，节点被加入结果集的顺序就是中序遍历。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '未走过的边' },
        { kind: 'rev', label: '已走过的边' }
      ],
      code: CODE_RECURSIVE,
      cases: CASES.map(makeRecursiveCase)
    },
    {
      id: 'iterative-stack',
      num: '02',
      tabLabel: '迭代',
      tabSmall: '显式栈',
      title: '显式栈迭代中序',
      sub: '一路压栈向左 / 弹出访问 / 转向右子树',
      file: '方法二 / stack',
      time: 'O(n)',
      space: 'O(n)',
      idea: '反复把 curr 压栈并向左走；无法再向左时弹栈访问，再让 curr 指向右孩子。',
      speed: 980,
      legend: [
        { kind: 'fwd', label: '未走过的边' },
        { kind: 'rev', label: '已走过的边' }
      ],
      code: CODE_ITERATIVE,
      cases: CASES.map(makeIterativeCase)
    }
  ]
};
