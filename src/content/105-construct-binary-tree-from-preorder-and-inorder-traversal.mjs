const CASES = [
  {
    label: '示例 1',
    preorder: [3, 9, 20, 15, 7],
    inorder: [9, 3, 15, 20, 7],
    output: '[3,9,20,null,null,15,7]'
  },
  {
    label: '示例 2',
    preorder: [-1],
    inorder: [-1],
    output: '[-1]'
  },
  {
    label: '左链',
    preorder: [1, 2, 3],
    inorder: [3, 2, 1],
    output: '[1,2,null,3]'
  },
  {
    label: '右链',
    preorder: [1, 2, 3],
    inorder: [1, 2, 3],
    output: '[1,null,2,null,3]'
  }
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    private Map<Integer, Integer> index = new HashMap<>();',
  '    private int[] preorder;',
  '',
  '    public TreeNode buildTree(int[] preorder, int[] inorder) {',
  '        this.preorder = preorder;',
  '        for (int i = 0; i < inorder.length; i++) {',
  '            index.put(inorder[i], i);',
  '        }',
  '        return build(0, preorder.length - 1, 0, inorder.length - 1);',
  '    }',
  '',
  '    private TreeNode build(int preL, int preR, int inL, int inR) {',
  '        if (preL > preR) {',
  '            return null;',
  '        }',
  '        int rootVal = preorder[preL];',
  '        TreeNode root = new TreeNode(rootVal);',
  '        int inRoot = index.get(rootVal);',
  '        int leftSize = inRoot - inL;',
  '        root.left = build(preL + 1, preL + leftSize, inL, inRoot - 1);',
  '        root.right = build(preL + leftSize + 1, preR, inRoot + 1, inR);',
  '        return root;',
  '    }',
  '}'
];

const CODE_ITERATIVE = [
  'class Solution {',
  '    public TreeNode buildTree(int[] preorder, int[] inorder) {',
  '        if (preorder.length == 0) {',
  '            return null;',
  '        }',
  '        TreeNode root = new TreeNode(preorder[0]);',
  '        Deque<TreeNode> stack = new ArrayDeque<>();',
  '        stack.push(root);',
  '        int inIndex = 0;',
  '',
  '        for (int i = 1; i < preorder.length; i++) {',
  '            TreeNode node = new TreeNode(preorder[i]);',
  '            TreeNode parent = stack.peek();',
  '',
  '            if (parent.val != inorder[inIndex]) {',
  '                parent.left = node;',
  '            } else {',
  '                while (!stack.isEmpty() && stack.peek().val == inorder[inIndex]) {',
  '                    parent = stack.pop();',
  '                    inIndex++;',
  '                }',
  '                parent.right = node;',
  '            }',
  '            stack.push(node);',
  '        }',
  '        return root;',
  '    }',
  '}'
];

function inputText(item) {
  return 'preorder = [' + item.preorder.join(',') + '], inorder = [' + item.inorder.join(',') + ']';
}

/* ───────────────── 建树与布局 ───────────────── */

function prepare(item) {
  const indexMap = new Map();
  item.inorder.forEach(function (value, index) {
    indexMap.set(value, index);
  });

  let nextId = 0;
  const byValue = new Map();

  function build(preL, preR, inL, inR) {
    if (preL > preR) return null;
    const value = item.preorder[preL];
    const node = {
      id: 't' + (nextId++),
      value: value,
      left: null,
      right: null,
      depth: 0,
      x: 50,
      y: 50
    };
    byValue.set(value, node);
    const inRoot = indexMap.get(value);
    const leftSize = inRoot - inL;
    node.left = build(preL + 1, preL + leftSize, inL, inRoot - 1);
    node.right = build(preL + leftSize + 1, preR, inRoot + 1, inR);
    return node;
  }

  const root = build(0, item.preorder.length - 1, 0, item.inorder.length - 1);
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

  nodes.forEach(function (node, index) {
    node.x = nodes.length === 1 ? 50 : ((index + 1) / (nodes.length + 1)) * 100;
    node.y = maxDepth === 0 ? 50 : 34 + (node.depth / maxDepth) * 46;
  });

  const edges = [];
  nodes.forEach(function (node) {
    if (node.left) edges.push({ from: node.id, to: node.left.id });
    if (node.right) edges.push({ from: node.id, to: node.right.id });
  });

  return {
    root: root,
    nodes: nodes,
    edges: edges,
    byValue: byValue,
    indexMap: indexMap
  };
}

function makeScene(tree) {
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

function buildIndexEntries(tree, hitValue) {
  const entries = [];
  tree.indexMap.forEach(function (index, value) {
    const entry = { key: String(value), value: String(index) };
    if (hitValue === value) entry.state = 'hit';
    entries.push(entry);
  });
  return { title: '中序索引 index（值 → 下标）', entries: entries };
}

function buildInorderEntries(tree, item, freshIndex) {
  return item.inorder.map(function (value, index) {
    const entry = { key: 'in[' + index + ']', value: String(value) };
    if (index === freshIndex) entry.state = 'fresh';
    return entry;
  });
}

/* ───────────────── 方法一：递归 + 哈希表 ───────────────── */

function buildRecursive(tree, item) {
  const preorder = item.preorder;
  const n = preorder.length;
  const states = [];
  const created = new Set();
  const done = new Set();
  const frames = [];
  const built = new Set();
  let seq = 0;

  function makeNodes(currentId) {
    const onStack = new Set(frames.map(function (frame) { return frame.node ? frame.node.id : null; }).filter(Boolean));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'idle';
      if (!created.has(node.id)) cls = 'is-hidden';
      else {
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
    return frames.map(function (frame) {
      return {
        key: frame.key,
        name: 'pre[' + frame.preL + '..' + frame.preR + ']',
        sub: 'in[' + frame.inL + '..' + frame.inR + ']',
        status: frame.status
      };
    });
  }

  function makeEdges() {
    return tree.edges.filter(function (edge) {
      return built.has(edge.from + '>' + edge.to);
    }).map(function (edge) {
      return { from: edge.from, to: edge.to, kind: 'built' };
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.currentId),
      edges: makeEdges(),
      pointers: opts.currentId
        ? [{ key: 'node', text: 'node = ' + tree.nodes.find(function (node) { return node.id === opts.currentId; }).value, cls: 'curr', node: opts.currentId }]
        : [],
      frames: makeFrames(),
      hud: { label: '已创建节点', value: created.size + ' / ' + n },
      line: opts.line,
      explain: opts.explain,
      map: buildIndexEntries(tree, opts.hitValue == null ? null : opts.hitValue)
    });
  }

  push({
    currentId: null,
    line: [6, 7, 8],
    hitValue: null,
    explain: '遍历 inorder 建立哈希表 <code>index</code>：值 → 中序下标。' +
      '之后每个根节点都能 O(1) 找到自己的中序位置，从而切分左右子树。'
  });

  function dfs(preL, preR, inL, inR, parent, via) {
    const frame = {
      key: 'b' + (seq++),
      node: null,
      preL: preL,
      preR: preR,
      inL: inL,
      inR: inR,
      status: 'active'
    };
    if (frames.length) frames[frames.length - 1].status = 'waiting';
    frames.push(frame);

    if (preL > preR) {
      frame.status = 'returned';
      push({
        currentId: null,
        line: via == null ? [10, 14, 15] : [14, 15],
        hitValue: null,
        explain: '<code>preL > preR</code>，区间为空，返回 null。'
      });
      frames.pop();
      return null;
    }

    const value = preorder[preL];
    const node = tree.byValue.get(value);
    created.add(node.id);
    frame.node = node;
    if (parent) built.add(parent.id + '>' + node.id);

    push({
      currentId: node.id,
      line: via == null ? [10, 14, 17, 18] : (via === 'left' ? [21, 14, 17, 18] : [22, 14, 17, 18]),
      hitValue: null,
      explain: '先序区间的第一个值 <code>preorder[' + preL + '] = ' + value +
        '</code> 就是当前子树的根，创建节点 ' + value + '。' +
        (parent ? '把它接到父节点 ' + parent.value + ' 的' + (via === 'left' ? '左' : '右') + '边。' : '它是整棵树的根。')
    });

    const inRoot = tree.indexMap.get(value);
    const leftSize = inRoot - inL;
    frame.sub = 'in[' + inL + '..' + inR + '] · left=' + leftSize;

    push({
      currentId: node.id,
      line: [19, 20],
      hitValue: value,
      explain: '在哈希表中查到 <code>' + value + '</code> 的中序下标是 ' + inRoot +
        '，所以左子树有 <code>leftSize = ' + inRoot + ' - ' + inL + ' = ' + leftSize +
        '</code> 个节点。'
    });

    dfs(preL + 1, preL + leftSize, inL, inRoot - 1, node, 'left');
    frame.status = 'active';

    dfs(preL + leftSize + 1, preR, inRoot + 1, inR, node, 'right');
    frame.status = 'active';

    done.add(node.id);
    frame.status = 'returned';

    push({
      currentId: node.id,
      line: [23],
      hitValue: null,
      explain: '节点 ' + value + ' 的左右子树都构建完成，返回该节点。'
    });

    frames.pop();
    return node;
  }

  dfs(0, n - 1, 0, n - 1, null, null);

  const finalNodes = {};
  tree.nodes.forEach(function (node) {
    finalNodes[node.id] = {
      x: node.x,
      y: node.y,
      state: node.id === tree.root.id ? 'done new-head' : 'done'
    };
  });

  states.push({
    nodes: finalNodes,
    edges: tree.edges.map(function (edge) {
      return { from: edge.from, to: edge.to, kind: 'built' };
    }),
    pointers: [],
    frames: [],
    hud: { label: '构建完成', value: serialize(tree.root) },
    line: [10],
    explain: '递归构建完成，得到的二叉树层序表示为 <code>' + serialize(tree.root) + '</code>。',
    map: buildIndexEntries(tree, null)
  });

  return states;
}

/* ───────────────── 方法二：迭代栈 ───────────────── */

function buildIterative(tree, item) {
  const preorder = item.preorder;
  const n = preorder.length;
  const states = [];
  const created = new Set();
  const done = new Set();
  const stack = [];
  const built = new Set();
  let inIndex = 0;

  function makeNodes(nodeFocus, doneFocus) {
    const inStack = new Set(stack.map(function (node) { return node.id; }));
    const nodes = {};

    tree.nodes.forEach(function (node) {
      let cls = 'is-hidden';
      if (created.has(node.id)) {
        cls = done.has(node.id) ? 'done' : 'idle';
        if (inStack.has(node.id)) cls = 'ahead';
        if (doneFocus && doneFocus.id === node.id) cls = 'done active';
        if (nodeFocus && nodeFocus.id === node.id) cls = 'new-head';
      }
      nodes[node.id] = { x: node.x, y: node.y, state: cls };
    });

    return nodes;
  }

  function makeFrames() {
    return stack.map(function (node, index) {
      return {
        key: node.id,
        name: String(node.value),
        sub: index === stack.length - 1 ? '栈顶' : '等待',
        status: index === stack.length - 1 ? 'active' : 'waiting'
      };
    });
  }

  function makeEdges() {
    return tree.edges.filter(function (edge) {
      return built.has(edge.from + '>' + edge.to);
    }).map(function (edge) {
      return { from: edge.from, to: edge.to, kind: 'built' };
    });
  }

  function makePointers(nodeFocus, parentFocus) {
    const out = [];
    if (nodeFocus) out.push({ key: 'node', text: 'node = ' + nodeFocus.value, cls: 'curr', node: nodeFocus.id });
    if (parentFocus) out.push({ key: 'parent', text: 'parent = ' + parentFocus.value, cls: 'left', node: parentFocus.id });
    return out;
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.nodeFocus, opts.doneFocus),
      edges: makeEdges(),
      pointers: makePointers(opts.nodeFocus, opts.parentFocus),
      frames: makeFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: { title: '中序遍历 inorder（inIndex 指向）', entries: buildInorderEntries(tree, item, inIndex) }
    });
  }

  const root = tree.byValue.get(preorder[0]);
  created.add(root.id);
  stack.push(root);

  push({
    nodeFocus: root,
    parentFocus: null,
    hud: { label: 'i', value: '0 / ' + (n - 1) },
    line: [3, 6, 7, 8, 9],
    explain: '用 <code>preorder[0] = ' + root.value + '</code> 创建根节点，压入栈；' +
      '<code>inIndex = 0</code> 指向中序序列的第一个元素。'
  });

  for (let i = 1; i < n; i++) {
    const node = tree.byValue.get(preorder[i]);
    created.add(node.id);
    const parent = stack[stack.length - 1];

    push({
      nodeFocus: node,
      parentFocus: parent,
      hud: { label: 'i', value: i + ' / ' + (n - 1) },
      line: [11, 12, 13],
      explain: '取出 <code>preorder[' + i + '] = ' + node.value + '</code> 创建节点，' +
        '当前栈顶 parent = ' + parent.value + '，比较 parent.val 与 <code>inorder[inIndex] = ' +
        item.inorder[inIndex] + '</code>。'
    });

    if (parent.value !== item.inorder[inIndex]) {
      built.add(parent.id + '>' + node.id);
      stack.push(node);

      push({
        nodeFocus: node,
        parentFocus: parent,
        hud: { label: 'i', value: i + ' / ' + (n - 1) },
        line: [15, 16, 24],
        explain: '<code>' + parent.value + ' != ' + item.inorder[inIndex] +
          '</code>，说明还没走到 parent 的左子树末尾，节点 ' + node.value +
          ' 是 ' + parent.value + ' 的左孩子；把它压栈。'
      });
    } else {
      let popped = null;
      while (stack.length && stack[stack.length - 1].value === item.inorder[inIndex]) {
        popped = stack.pop();
        done.add(popped.id);
        inIndex++;

        push({
          nodeFocus: node,
          doneFocus: popped,
          parentFocus: stack.length ? stack[stack.length - 1] : null,
          hud: { label: 'i', value: i + ' / ' + (n - 1) },
          line: [18, 19, 20],
          explain: '栈顶 ' + popped.value + ' 等于 <code>inorder[inIndex]</code>，' +
            '说明它的左子树已经处理完；弹出它，<code>inIndex</code> 右移到 ' + inIndex + '。'
        });
      }

      built.add(popped.id + '>' + node.id);
      stack.push(node);

      push({
        nodeFocus: node,
        parentFocus: popped,
        hud: { label: 'i', value: i + ' / ' + (n - 1) },
        line: [22, 23, 24],
        explain: '弹栈结束后，parent = ' + popped.value + '，节点 ' + node.value +
          ' 是它的右孩子；连接后把 ' + node.value + ' 压栈。'
      });
    }
  }

  const finalNodes = {};
  tree.nodes.forEach(function (node) {
    finalNodes[node.id] = {
      x: node.x,
      y: node.y,
      state: node.id === tree.root.id ? 'done new-head' : 'done'
    };
  });

  states.push({
    nodes: finalNodes,
    edges: tree.edges.map(function (edge) {
      return { from: edge.from, to: edge.to, kind: 'built' };
    }),
    pointers: [],
    frames: [],
    hud: { label: '构建完成', value: serialize(tree.root) },
    line: [26],
    explain: '先序序列处理完毕，返回根节点，构造出的二叉树层序表示为 <code>' +
      serialize(tree.root) + '</code>。',
    map: { title: '中序遍历 inorder（inIndex 指向）', entries: buildInorderEntries(tree, item, -1) }
  });

  return states;
}

function makeRecursiveCase(item) {
  const tree = prepare(item);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildRecursive(tree, item)
  };
}

function makeIterativeCase(item) {
  const tree = prepare(item);
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(tree),
    states: buildIterative(tree, item)
  };
}

export default {
  id: 105,
  slug: 'construct-binary-tree-from-preorder-and-inorder-traversal',
  title: '从前序与中序遍历序列构造二叉树',
  englishTitle: 'Construct Binary Tree from Preorder and Inorder Traversal',
  difficulty: '中等',
  tags: ['二叉树', '深度优先搜索', '哈希表', '栈'],
  example: {
    input: 'preorder = [3,9,20,15,7], inorder = [9,3,15,20,7]',
    output: '[3,9,20,null,null,15,7]'
  },
  solutions: [
    {
      id: 'recursive-map',
      num: '01',
      tabLabel: '递归 + 哈希',
      tabSmall: 'O(n) 切分',
      title: '递归切分区间',
      sub: '先序定根 / 中序分左右',
      file: '方法一 / recursion',
      time: 'O(n)',
      space: 'O(n)',
      idea: '先序区间的第一个元素是根；在中序区间中找到根的位置，就能确定左子树的节点数，从而把两个数组的区间同时切分。用哈希表把「值 → 中序下标」的查找降到 O(1)。',
      speed: 880,
      legend: [
        { kind: 'built', label: '新建的父子边' },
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
      tabSmall: '先序入栈',
      title: '迭代栈构造',
      sub: '比较栈顶与 inIndex / 弹栈找右父亲',
      file: '方法二 / stack',
      time: 'O(n)',
      space: 'O(h)',
      idea: '按先序顺序创建节点。若栈顶值不等于 inorder[inIndex]，新节点是栈顶的左孩子；否则不断弹栈直到不相等，最后弹出的节点就是新节点的父节点，新节点接在它的右边。',
      speed: 900,
      legend: [
        { kind: 'built', label: '新建的父子边' },
        { kind: 'chip fresh', label: '新创建节点' },
        { kind: 'chip ahead', label: '栈中节点' },
        { kind: 'chip done', label: '已出栈 / 已完成' }
      ],
      code: CODE_ITERATIVE,
      cases: CASES.map(makeIterativeCase)
    }
  ]
};
