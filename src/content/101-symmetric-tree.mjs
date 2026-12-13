const CASES = [
  { label: '示例 1', values: [1, 2, 2, 3, 4, 4, 3], output: 'true' },
  { label: '示例 2', values: [1, 2, 2, null, 3, null, 3], output: 'false' },
  { label: '单节点', values: [1], output: 'true' },
  { label: '结构不对称', values: [1, 2, 2, 3, 3], output: 'false' }
];

const CODE_RECURSIVE = [
  'class Solution {',
  '    public boolean isSymmetric(TreeNode root) {',
  '        if (root == null) {',
  '            return true;',
  '        }',
  '        return isMirror(root.left, root.right);',
  '    }',
  '',
  '    private boolean isMirror(TreeNode p, TreeNode q) {',
  '        if (p == null && q == null) {',
  '            return true;',
  '        }',
  '        if (p == null || q == null) {',
  '            return false;',
  '        }',
  '        if (p.val != q.val) {',
  '            return false;',
  '        }',
  '        return isMirror(p.left, q.right)',
  '            && isMirror(p.right, q.left);',
  '    }',
  '}'
];

const CODE_ITERATIVE = [
  'class Solution {',
  '    public boolean isSymmetric(TreeNode root) {',
  '        if (root == null) {',
  '            return true;',
  '        }',
  '        Queue<TreeNode> queue = new LinkedList<>();',
  '        queue.offer(root.left);',
  '        queue.offer(root.right);',
  '        while (!queue.isEmpty()) {',
  '            TreeNode p = queue.poll();',
  '            TreeNode q = queue.poll();',
  '            if (p == null && q == null) {',
  '                continue;',
  '            }',
  '            if (p == null || q == null) {',
  '                return false;',
  '            }',
  '            if (p.val != q.val) {',
  '                return false;',
  '            }',
  '            queue.offer(p.left);',
  '            queue.offer(q.right);',
  '            queue.offer(p.right);',
  '            queue.offer(q.left);',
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
  const empty = {
    root: null,
    nodes: [],
    ghosts: [],
    allNodes: [],
    ghostFor: new Map(),
    edges: [],
    maxDepth: 0
  };
  if (!values.length || values[0] == null) return empty;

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

  // 为画得下的空孩子位置创建 ghost 节点，比较到 null 时可以直观看到缺口。
  const ghosts = [];
  const ghostFor = new Map();
  nodes.forEach(function (node) {
    if (node.depth >= maxDepth) return;
    ['left', 'right'].forEach(function (side) {
      const child = side === 'left' ? node.left : node.right;
      if (child) return;
      const id = 'g' + node.id + (side === 'left' ? 'L' : 'R');
      const x = Math.max(4, Math.min(96, node.x + (side === 'left' ? -12 : 12)));
      const y = 34 + ((node.depth + 1) / maxDepth) * 46;
      const ghost = { id: id, ghost: true, parentId: node.id, side: side, x: x, y: y };
      ghosts.push(ghost);
      ghostFor.set(node.id + ':' + side, ghost);
    });
  });

  return {
    root: root,
    nodes: nodes,
    ghosts: ghosts,
    allNodes: nodes.concat(ghosts),
    ghostFor: ghostFor,
    edges: edges,
    maxDepth: maxDepth
  };
}

function makeScene(tree) {
  if (!tree.root) {
    return {
      type: 'binary-tree',
      nodes: [{ id: 'nullRoot', ghost: true, label: 'null' }],
      rowLabels: []
    };
  }
  const defs = tree.nodes.map(function (node) {
    return { id: node.id, value: node.value };
  }).concat(tree.ghosts.map(function (ghost) {
    return { id: ghost.id, ghost: true, label: 'null' };
  }));
  return { type: 'binary-tree', nodes: defs, rowLabels: [] };
}

function childRef(tree, node, side) {
  const direct = side === 'left' ? node.left : node.right;
  if (direct) return direct;
  return tree.ghostFor.get(node.id + ':' + side) || null;
}

function refLabel(ref) {
  if (!ref || ref.ghost) return 'null';
  return String(ref.value);
}

function refId(ref) {
  return ref && ref.id ? ref.id : null;
}

function pairPointers(p, q) {
  const out = [];
  if (p) out.push({ key: 'p', text: 'p = ' + refLabel(p), cls: 'left', node: p.id });
  if (q) out.push({ key: 'q', text: 'q = ' + refLabel(q), cls: 'right', node: q.id });
  return out;
}

function makeNodes(tree, opts) {
  const nodes = {};
  tree.allNodes.forEach(function (def) {
    if (def.ghost) {
      let cls = 'is-hidden';
      if (def.id === opts.pId) {
        cls = opts.mismatch ? 'new-head' : 'active';
      } else if (def.id === opts.qId) {
        cls = opts.mismatch ? 'new-head' : 'ahead';
      } else if (opts.bad && opts.bad.has(def.id)) {
        cls = 'new-head';
      } else if (opts.revealed && opts.revealed.has(def.id)) {
        cls = 'idle';
      }
      nodes[def.id] = { x: def.x, y: def.y, state: cls };
      return;
    }

    let cls = 'idle';
    if (opts.done && opts.done.has(def.id)) cls = 'done';
    if (opts.bad && opts.bad.has(def.id)) cls = 'new-head';
    if (def.id === opts.pId) cls = opts.mismatch ? 'new-head' : 'active';
    if (def.id === opts.qId) cls = opts.mismatch ? 'new-head' : 'ahead';
    nodes[def.id] = { x: def.x, y: def.y, state: cls };
  });
  return nodes;
}

function fwdEdges(tree) {
  return tree.edges.map(function (edge) {
    return { from: edge.from, to: edge.to, kind: 'fwd' };
  });
}

/* ───────────────── 解法一：递归比较镜像对 ───────────────── */

function buildRecursive(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '结果', value: 'true' },
      line: [3, 4],
      explain: 'root 为 null，空树按轴对称处理，直接返回 true。'
    }];
  }

  const states = [];
  const done = new Set();
  const bad = new Set();
  const revealed = new Set();
  const stack = [];
  let callSeq = 0;
  let finalLine = [17];
  let result = true;

  function makeFrames() {
    return stack.map(function (frame) {
      return {
        key: frame.key,
        name: 'isMirror(' + refLabel(frame.p) + ', ' + refLabel(frame.q) + ')',
        sub: frame.sub,
        status: frame.status
      };
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(tree, {
        pId: opts.pId,
        qId: opts.qId,
        mismatch: opts.mismatch,
        done: done,
        bad: bad,
        revealed: revealed
      }),
      edges: fwdEdges(tree),
      pointers: pairPointers(opts.p, opts.q),
      frames: makeFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  function dfs(p, q, via) {
    const frame = {
      key: 'c' + (callSeq++),
      p: p,
      q: q,
      sub: via === 'outer' ? '外侧' : (via === 'inner' ? '内侧' : '根'),
      status: 'active'
    };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    if (p && p.ghost) revealed.add(p.id);
    if (q && q.ghost) revealed.add(q.id);

    push({
      pId: refId(p),
      qId: refId(q),
      p: p,
      q: q,
      hud: { label: '当前比较', value: refLabel(p) + ' vs ' + refLabel(q) },
      line: via == null ? [6] : (via === 'outer' ? [19] : [20]),
      explain: via == null
        ? '检查根节点：调用 <code>isMirror(root.left, root.right)</code>，把左右孩子作为第一对镜像节点。'
        : '继续递归比较' + (via === 'outer' ? '外侧' : '内侧') + '的一对节点：' +
          '<code>' + refLabel(p) + '</code> 与 <code>' + refLabel(q) + '</code>。'
    });

    const pNull = !p || p.ghost;
    const qNull = !q || q.ghost;

    if (pNull && qNull) {
      frame.sub = '返回 true';
      frame.status = 'returned';
      push({
        pId: refId(p),
        qId: refId(q),
        p: p,
        q: q,
        hud: { label: '这一对', value: 'null 与 null' },
        line: [10, 11],
        explain: '两个节点都是 null，这一对镜像成立，返回 true。'
      });
      stack.pop();
      return true;
    }

    if (pNull || qNull) {
      const real = pNull ? q : p;
      bad.add(refId(p));
      bad.add(refId(q));
      result = false;
      finalLine = [13, 14];
      frame.sub = '返回 false';
      frame.status = 'returned';
      push({
        pId: refId(p),
        qId: refId(q),
        p: p,
        q: q,
        mismatch: true,
        hud: { label: '结果', value: 'false' },
        line: [13, 14],
        explain: '一个节点是 null，另一个是 <code>' + refLabel(real) + '</code>，两边结构不对称，返回 false。'
      });
      stack.pop();
      return false;
    }

    if (p.value !== q.value) {
      bad.add(p.id);
      bad.add(q.id);
      result = false;
      finalLine = [16, 17];
      frame.sub = '返回 false';
      frame.status = 'returned';
      push({
        pId: p.id,
        qId: q.id,
        p: p,
        q: q,
        mismatch: true,
        hud: { label: '结果', value: 'false' },
        line: [16, 17],
        explain: '节点值 <code>' + p.value + '</code> 与 <code>' + q.value + '</code> 不相等，返回 false。'
      });
      stack.pop();
      return false;
    }

    push({
      pId: p.id,
      qId: q.id,
      p: p,
      q: q,
      hud: { label: '值比较', value: p.value + ' = ' + q.value },
      line: [16],
      explain: '两个节点的值都是 ' + p.value + '，相等，继续递归检查外侧和内侧两对孩子。'
    });

    frame.sub = '外侧';
    frame.status = 'active';
    const outerOk = dfs(childRef(tree, p, 'left'), childRef(tree, q, 'right'), 'outer');
    frame.status = 'active';

    if (!outerOk) {
      frame.sub = '返回 false';
      frame.status = 'returned';
      push({
        pId: p.id,
        qId: q.id,
        p: p,
        q: q,
        hud: { label: '结果', value: 'false' },
        line: [19, 20],
        explain: '外侧比较返回 false，<code>&&</code> 短路，不再检查内侧，' +
          '<code>isMirror(' + p.value + ', ' + q.value + ')</code> 返回 false。'
      });
      stack.pop();
      return false;
    }

    frame.sub = '内侧';
    frame.status = 'active';
    const innerOk = dfs(childRef(tree, p, 'right'), childRef(tree, q, 'left'), 'inner');
    frame.status = 'active';

    if (!innerOk) {
      frame.sub = '返回 false';
      frame.status = 'returned';
      push({
        pId: p.id,
        qId: q.id,
        p: p,
        q: q,
        hud: { label: '结果', value: 'false' },
        line: [19, 20],
        explain: '内侧比较返回 false，<code>isMirror(' + p.value + ', ' + q.value + ')</code> 返回 false。'
      });
      stack.pop();
      return false;
    }

    done.add(p.id);
    done.add(q.id);
    frame.sub = '返回 true';
    frame.status = 'returned';
    push({
      pId: p.id,
      qId: q.id,
      p: p,
      q: q,
      hud: { label: '返回', value: 'true' },
      line: [19, 20],
      explain: '外侧和内侧两对子树都互为镜像，节点 ' + p.value + ' 与 ' + q.value + ' 这一对成立，返回 true。'
    });
    stack.pop();
    return true;
  }

  result = dfs(
    childRef(tree, tree.root, 'left'),
    childRef(tree, tree.root, 'right'),
    null
  );

  const finalDone = new Set(done);
  if (result) tree.nodes.forEach(function (node) { finalDone.add(node.id); });

  states.push({
    nodes: makeNodes(tree, {
      pId: null,
      qId: null,
      done: finalDone,
      bad: bad,
      revealed: revealed
    }),
    edges: fwdEdges(tree),
    pointers: [],
    frames: [],
    hud: { label: '结果', value: result ? 'true' : 'false' },
    line: result ? [6] : finalLine,
    explain: result
      ? '所有镜像对都检查通过，左右子树互为镜像，这棵树轴对称，返回 true。'
      : '存在不对称的节点对，这棵树不是轴对称的，返回 false。'
  });

  return states;
}

/* ───────────────── 解法二：队列成对检查 ───────────────── */

function buildIterative(tree) {
  if (!tree.root) {
    return [{
      nodes: { nullRoot: { x: 50, y: 50, state: 'ghost' } },
      edges: [],
      pointers: [],
      frames: [],
      hud: { label: '结果', value: 'true' },
      line: [3, 4],
      explain: 'root 为 null，空树按轴对称处理，直接返回 true。'
    }];
  }

  const states = [];
  const done = new Set();
  const bad = new Set();
  const revealed = new Set();
  const queue = [];
  let seq = 0;
  let result = true;
  let finalLine = [26];

  function enqueue(ref, role) {
    queue.push({ ref: ref, role: role, seq: seq++ });
  }

  function makeQueueFrames() {
    return queue.map(function (item, index) {
      return {
        key: 'q' + item.seq,
        name: refLabel(item.ref),
        sub: item.role,
        status: index < 2 ? 'active' : 'waiting'
      };
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(tree, {
        pId: opts.pId,
        qId: opts.qId,
        mismatch: opts.mismatch,
        done: done,
        bad: bad,
        revealed: revealed
      }),
      edges: fwdEdges(tree),
      pointers: pairPointers(opts.p, opts.q),
      frames: makeQueueFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  enqueue(childRef(tree, tree.root, 'left'), 'root.left');
  enqueue(childRef(tree, tree.root, 'right'), 'root.right');

  push({
    hud: { label: '队列大小', value: '2' },
    line: [6, 7, 8],
    explain: '初始化：把根节点的左右孩子成对入队，队列中的相邻两项就是一对待比较的镜像节点。'
  });

  while (queue.length) {
    const itemP = queue.shift();
    const itemQ = queue.shift();
    const p = itemP.ref;
    const q = itemQ.ref;
    const pNull = !p || p.ghost;
    const qNull = !q || q.ghost;

    if (p && p.ghost) revealed.add(p.id);
    if (q && q.ghost) revealed.add(q.id);

    push({
      pId: refId(p),
      qId: refId(q),
      p: p,
      q: q,
      hud: { label: '当前比较', value: refLabel(p) + ' vs ' + refLabel(q) },
      line: [10, 11],
      explain: '连续两次出队，取出成对节点：<code>p = ' + refLabel(p) + '</code>，<code>q = ' +
        refLabel(q) + '</code>，检查它们是否互为镜像。'
    });

    if (pNull && qNull) {
      push({
        hud: { label: '这一对', value: '都是 null' },
        line: [12, 13],
        explain: '两个节点都是 null，这一对天然对称，<code>continue</code> 跳过，继续检查后面的节点对。'
      });
      continue;
    }

    if (pNull || qNull) {
      const real = pNull ? q : p;
      bad.add(refId(p));
      bad.add(refId(q));
      result = false;
      finalLine = [15, 16];
      push({
        pId: refId(p),
        qId: refId(q),
        p: p,
        q: q,
        mismatch: true,
        hud: { label: '结果', value: 'false' },
        line: [15, 16],
        explain: '一个节点是 null，另一个是 <code>' + refLabel(real) + '</code>，结构不对称，直接返回 false。'
      });
      break;
    }

    if (p.value !== q.value) {
      bad.add(p.id);
      bad.add(q.id);
      result = false;
      finalLine = [18, 19];
      push({
        pId: p.id,
        qId: q.id,
        p: p,
        q: q,
        mismatch: true,
        hud: { label: '结果', value: 'false' },
        line: [18, 19],
        explain: '节点值 <code>' + p.value + '</code> 与 <code>' + q.value + '</code> 不相等，返回 false。'
      });
      break;
    }

    done.add(p.id);
    done.add(q.id);
    push({
      pId: p.id,
      qId: q.id,
      p: p,
      q: q,
      hud: { label: '值比较', value: p.value + ' = ' + q.value },
      line: [18],
      explain: '两个节点的值都是 ' + p.value + '，相等；把它们的镜像孩子按「外侧、内侧」顺序入队。'
    });

    enqueue(childRef(tree, p, 'left'), 'p.left');
    enqueue(childRef(tree, q, 'right'), 'q.right');
    enqueue(childRef(tree, p, 'right'), 'p.right');
    enqueue(childRef(tree, q, 'left'), 'q.left');

    push({
      pId: p.id,
      qId: q.id,
      p: p,
      q: q,
      hud: { label: '队列大小', value: String(queue.length) },
      line: [21, 22, 23, 24],
      explain: '按镜像顺序入队：<code>p.left</code> 与 <code>q.right</code> 是外侧一对，' +
        '<code>p.right</code> 与 <code>q.left</code> 是内侧一对。'
    });
  }

  const finalDone = new Set(done);
  if (result) tree.nodes.forEach(function (node) { finalDone.add(node.id); });

  states.push({
    nodes: makeNodes(tree, {
      pId: null,
      qId: null,
      done: finalDone,
      bad: bad,
      revealed: revealed
    }),
    edges: fwdEdges(tree),
    pointers: [],
    frames: [],
    hud: { label: '结果', value: result ? 'true' : 'false' },
    line: result ? [26] : finalLine,
    explain: result
      ? '队列为空，所有成对节点都检查通过，这棵树轴对称，返回 true。'
      : '发现不对称的节点对，提前返回 false，队列中剩余的节点不再检查。'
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
  id: 101,
  slug: 'symmetric-tree',
  title: '对称二叉树',
  englishTitle: 'Symmetric Tree',
  difficulty: '简单',
  tags: ['二叉树', '深度优先搜索', '广度优先搜索', '递归'],
  example: {
    input: 'root = [1,2,2,3,4,4,3]',
    output: 'true'
  },
  solutions: [
    {
      id: 'dfs-mirror',
      num: '01',
      tabLabel: '递归',
      tabSmall: '镜像比较',
      title: '递归比较镜像节点对',
      sub: '外侧对 / 内侧对 / 空节点判断',
      file: '方法一 / recursion',
      time: 'O(n)',
      space: 'O(h)',
      idea: '把左子树和右子树当作一对镜像来比较：值相等时，继续比较 p.left 与 q.right（外侧）、p.right 与 q.left（内侧）；一方为空另一方不为空则不对称。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '当前节点 p' },
        { kind: 'chip ahead', label: '当前节点 q' },
        { kind: 'chip done', label: '已确认对称' },
        { kind: 'chip match', label: '不匹配 / null 缺口' }
      ],
      code: CODE_RECURSIVE,
      cases: CASES.map(makeRecursiveCase)
    },
    {
      id: 'bfs-queue',
      num: '02',
      tabLabel: '迭代',
      tabSmall: '队列成对',
      title: '队列成对比较镜像',
      sub: '每次出队两个 / 孩子按镜像顺序入队',
      file: '方法二 / BFS',
      time: 'O(n)',
      space: 'O(n)',
      idea: '队列中相邻两项是一对镜像节点。每次取出两个：都为空继续；一个为空返回 false；值不同返回 false；否则按外侧、内侧顺序把四个孩子入队。',
      speed: 950,
      legend: [
        { kind: 'chip fresh', label: '当前节点 p' },
        { kind: 'chip ahead', label: '当前节点 q' },
        { kind: 'chip done', label: '已确认对称' },
        { kind: 'chip match', label: '不匹配 / null 缺口' }
      ],
      code: CODE_ITERATIVE,
      cases: CASES.map(makeIterativeCase)
    }
  ]
};
