const CASES = [
  {
    label: '示例操作序列',
    input: 'insert: apple, app · query: apple, app',
    output: '[null, null, true, false, true, null, true]',
    ops: [
      { op: 'init' },
      { op: 'insert', word: 'apple' },
      { op: 'search', word: 'apple' },
      { op: 'search', word: 'app' },
      { op: 'startsWith', word: 'app' },
      { op: 'insert', word: 'app' },
      { op: 'search', word: 'app' }
    ]
  },
  {
    label: '共享前缀与分支',
    input: 'insert: app, apt, ape · query: app, ap',
    output: '[null, null, null, null, true, false, true]',
    ops: [
      { op: 'init' },
      { op: 'insert', word: 'app' },
      { op: 'insert', word: 'apt' },
      { op: 'insert', word: 'ape' },
      { op: 'search', word: 'app' },
      { op: 'search', word: 'ap' },
      { op: 'startsWith', word: 'ap' }
    ]
  }
];

const CODE_ARRAY = [
  'class Trie {',
  '    private Trie[] children = new Trie[26];',
  '    private boolean isEnd;',
  '',
  '    public void insert(String word) {',
  '        Trie node = this;',
  '        for (char ch : word.toCharArray()) {',
  '            int i = ch - \'a\';',
  '            if (node.children[i] == null) node.children[i] = new Trie();',
  '            node = node.children[i];',
  '        }',
  '        node.isEnd = true;',
  '    }',
  '',
  '    public boolean search(String word) {',
  '        Trie node = searchPrefix(word);',
  '        return node != null && node.isEnd;',
  '    }',
  '',
  '    public boolean startsWith(String prefix) {',
  '        return searchPrefix(prefix) != null;',
  '    }',
  '',
  '    private Trie searchPrefix(String prefix) {',
  '        Trie node = this;',
  '        for (char ch : prefix.toCharArray()) {',
  '            int i = ch - \'a\';',
  '            if (node.children[i] == null) return null;',
  '            node = node.children[i];',
  '        }',
  '        return node;',
  '    }',
  '}'
];

const CODE_MAP = [
  'class Trie {',
  '    private Map<Character, Trie> children = new HashMap<>();',
  '    private boolean isEnd;',
  '',
  '    public void insert(String word) {',
  '        Trie node = this;',
  '        for (char ch : word.toCharArray()) {',
  '            if (!node.children.containsKey(ch)) {',
  '                node.children.put(ch, new Trie());',
  '            }',
  '            node = node.children.get(ch);',
  '        }',
  '        node.isEnd = true;',
  '    }',
  '',
  '    public boolean search(String word) {',
  '        Trie node = searchPrefix(word);',
  '        return node != null && node.isEnd;',
  '    }',
  '',
  '    public boolean startsWith(String prefix) {',
  '        return searchPrefix(prefix) != null;',
  '    }',
  '',
  '    private Trie searchPrefix(String prefix) {',
  '        Trie node = this;',
  '        for (char ch : prefix.toCharArray()) {',
  '            if (!node.children.containsKey(ch)) return null;',
  '            node = node.children.get(ch);',
  '        }',
  '        return node;',
  '    }',
  '}'
];

const LINES_ARRAY = {
  init: [2, 3],
  insertStart: [6],
  insertCheck: [7, 8, 9],
  insertCreate: [9],
  insertMove: [10],
  insertEnd: [12],
  searchStart: [16, 25],
  prefixStep: [26, 27, 28, 29],
  failSearch: [28, 31, 17],
  failStarts: [28, 31, 21],
  searchResult: [17],
  startsResult: [21],
  keyNote: function (ch) {
    return '（i = ' + (ch.charCodeAt(0) - 97) + '）';
  }
};

const LINES_MAP = {
  init: [2, 3],
  insertStart: [6],
  insertCheck: [7, 8],
  insertCreate: [9],
  insertMove: [11],
  insertEnd: [13],
  searchStart: [17, 26],
  prefixStep: [27, 28, 29],
  failSearch: [28, 31, 18],
  failStarts: [28, 31, 22],
  searchResult: [18],
  startsResult: [22],
  keyNote: function () {
    return '';
  }
};

function codeChar(ch) {
  return "<code>'" + ch + "'</code>";
}

function round(n) {
  return Math.round(n * 100) / 100;
}

function buildCase(item, lines) {
  let seq = 1;
  const root = { id: 't0', ch: '根', parent: null, depth: 0, children: [], isEnd: false };
  const allNodes = [root];
  const visible = [root];
  const stored = [];
  const raw = [];

  function childOf(node, ch) {
    for (let i = 0; i < node.children.length; i++) {
      if (node.children[i].ch === ch) return node.children[i];
    }
    return null;
  }

  function addChild(parent, ch) {
    const node = {
      id: 't' + seq++,
      ch: ch,
      parent: parent,
      depth: parent.depth + 1,
      children: [],
      isEnd: false
    };
    parent.children.push(node);
    allNodes.push(node);
    visible.push(node);
    return node;
  }

  function classesFor(current, path, extra) {
    const onPath = new Set(path.map(function (node) { return node.id; }));
    const classes = {};

    visible.forEach(function (node) {
      let cls = node.isEnd ? 'done' : 'idle';
      if (onPath.has(node.id)) cls = 'ahead';
      if (node === current) cls = node.isEnd ? 'done active' : 'active';
      classes[node.id] = cls;
    });

    if (extra) Object.assign(classes, extra);
    return classes;
  }

  function edgesFor(builtId) {
    const edges = [];
    visible.forEach(function (node) {
      if (!node.parent) return;
      edges.push({
        from: node.parent.id,
        to: node.id,
        kind: node.id === builtId ? 'built' : 'fwd'
      });
    });
    return edges;
  }

  function mapFor(freshWord, hits) {
    return {
      title: '已存单词 · 金色 = isEnd',
      entries: stored.map(function (entry) {
        let state = '';
        if (entry.word === freshWord) state = 'fresh';
        else if (hits && hits.indexOf(entry.word) !== -1) state = 'hit';
        return { key: entry.word, value: 'isEnd', state: state };
      })
    };
  }

  function push(options) {
    raw.push({
      visible: visible.map(function (node) { return node.id; }),
      classes: classesFor(options.current, options.path || [], options.extra),
      edges: edgesFor(options.built),
      hud: options.hud,
      line: options.line,
      explain: options.explain,
      map: mapFor(options.freshWord, options.hits)
    });
  }

  item.ops.forEach(function (op, opIndex) {
    if (op.op === 'init') {
      push({
        current: root,
        path: [],
        hud: { label: '操作 ' + (opIndex + 1) + '/' + item.ops.length, value: 'new Trie()' },
        line: lines.init,
        explain: '初始化：创建一个空的 Trie，根节点不存放字符，所有单词都从根节点出发；此时没有任何子节点，所有 isEnd 均为 false。'
      });
      return;
    }

    const word = op.word;
    const hud = {
      label: '操作 ' + (opIndex + 1) + '/' + item.ops.length,
      value: op.op + '("' + word + '")'
    };

    if (op.op === 'insert') {
      let node = root;
      const path = [];

      push({
        current: node,
        path: path,
        hud: hud,
        line: lines.insertStart,
        explain: '插入 <code>"' + word + '"</code>：从根节点出发，沿每个字符向下查找；没有对应子节点时就新建一个 Trie 节点。'
      });

      for (let k = 0; k < word.length; k++) {
        const ch = word[k];
        const note = lines.keyNote(ch);
        const child = childOf(node, ch);

        if (child) {
          push({
            current: node,
            path: path,
            hud: hud,
            line: lines.insertCheck,
            explain: '字符 ' + codeChar(ch) + note + '：对应的子节点已经存在，可以直接复用，不需要新建。'
          });
          path.push(node);
          node = child;
          push({
            current: node,
            path: path,
            hud: hud,
            line: lines.insertMove,
            explain: '沿已有边下移到节点 ' + codeChar(ch) + '，继续处理下一个字符。'
          });
        } else {
          push({
            current: node,
            path: path,
            hud: hud,
            line: lines.insertCheck,
            explain: '字符 ' + codeChar(ch) + note + '：当前节点没有这个字符的子节点，需要创建一个新的 Trie 节点。'
          });
          const created = addChild(node, ch);
          const extra = {};
          extra[created.id] = 'new-head';
          push({
            current: node,
            path: path,
            hud: hud,
            line: lines.insertCreate,
            built: created.id,
            extra: extra,
            explain: '创建新节点 ' + codeChar(ch) + '（蓝色），并把它挂到当前节点的子节点集合中；对应的边标为橙色。'
          });
          path.push(node);
          node = created;
          push({
            current: node,
            path: path,
            hud: hud,
            line: lines.insertMove,
            explain: 'node 下移到新创建的节点 ' + codeChar(ch) + '。'
          });
        }
      }

      node.isEnd = true;
      stored.push({ word: word, node: node });
      push({
        current: node,
        path: path,
        hud: { label: '结果', value: 'null' },
        line: lines.insertEnd,
        freshWord: word,
        explain: '字符全部处理完毕，把最后一个节点 ' + codeChar(word[word.length - 1]) +
          ' 的 <code>isEnd</code> 置为 true：金色节点表示单词结尾，此时 <code>"' + word +
          '"</code> 才真正算被存入。'
      });
      return;
    }

    const isSearch = op.op === 'search';
    let node = root;
    const path = [];
    let failed = false;

    push({
      current: node,
      path: path,
      hud: hud,
      line: lines.searchStart,
      explain: (isSearch ? '查询单词' : '检查前缀') + ' <code>"' + word +
        '"</code>：先调用 <code>searchPrefix</code>，从根节点沿字符逐层向下走。'
    });

    for (let k = 0; k < word.length; k++) {
      const ch = word[k];
      const note = lines.keyNote(ch);
      const child = childOf(node, ch);

      if (!child) {
        push({
          current: node,
          path: path,
          hud: { label: '结果', value: 'false' },
          line: isSearch ? lines.failSearch : lines.failStarts,
          explain: '字符 ' + codeChar(ch) + note + '：当前节点没有这个子节点，路径中断，<code>searchPrefix</code> 返回 null，结果为 <code>false</code>。'
        });
        failed = true;
        break;
      }

      path.push(node);
      node = child;
      push({
        current: node,
        path: path,
        hud: hud,
        line: lines.prefixStep,
        explain: '字符 ' + codeChar(ch) + note + '：命中子节点，<code>node</code> 下移一层。'
      });
    }

    if (failed) return;

    if (isSearch) {
      const ok = node.isEnd;
      push({
        current: node,
        path: path,
        hud: { label: '结果', value: String(ok) },
        line: lines.searchResult,
        hits: ok ? [word] : [],
        explain: ok
          ? '路径完整且当前节点 <code>isEnd == true</code>：<code>"' + word + '"</code> 是已存单词，返回 <code>true</code>。'
          : '路径虽然存在，但当前节点 <code>isEnd == false</code>：<code>"' + word +
            '"</code> 只是别的单词的前缀，不是已存单词，返回 <code>false</code>。'
      });
      return;
    }

    const hits = stored.filter(function (entry) {
      return entry.word.indexOf(word) === 0;
    }).map(function (entry) { return entry.word; });

    push({
      current: node,
      path: path,
      hud: { label: '结果', value: 'true' },
      line: lines.startsResult,
      hits: hits,
      explain: '前缀 <code>"' + word + '"</code> 的路径完整存在，返回 <code>true</code>：' +
        '<code>startsWith</code> 只要求路径存在，不要求当前节点是单词结尾。' +
        (hits.length ? '命中前缀的单词：' + hits.join('、') + '。' : '')
    });
  });

  /* ── 树形布局：叶子按顺序横向展开，内部节点取子节点均值 ── */
  const leaves = [];
  (function collect(node) {
    if (!node.children.length) {
      leaves.push(node);
      return;
    }
    node.children.forEach(collect);
  })(root);

  leaves.forEach(function (leaf, index) {
    leaf.x = leaves.length === 1
      ? 50
      : 15 + (70 * index) / (leaves.length - 1);
  });

  (function assignX(node) {
    if (!node.children.length) return;
    node.children.forEach(assignX);
    let sum = 0;
    node.children.forEach(function (child) { sum += child.x; });
    node.x = sum / node.children.length;
  })(root);

  let maxDepth = 0;
  allNodes.forEach(function (node) {
    if (node.depth > maxDepth) maxDepth = node.depth;
  });
  allNodes.forEach(function (node) {
    node.y = maxDepth === 0 ? 45 : 20 + (node.depth * 56) / maxDepth;
  });

  const scene = {
    type: 'binary-tree',
    nodes: allNodes.map(function (node) {
      return { id: node.id, value: node.ch };
    }),
    rowLabels: []
  };

  const states = raw.map(function (state) {
    const shown = new Set(state.visible);
    const nodes = {};
    allNodes.forEach(function (node) {
      nodes[node.id] = {
        x: round(node.x),
        y: round(node.y),
        state: shown.has(node.id) ? (state.classes[node.id] || 'idle') : 'is-hidden'
      };
    });
    return {
      nodes: nodes,
      edges: state.edges,
      pointers: [],
      frames: [],
      hud: state.hud,
      line: state.line,
      explain: state.explain,
      map: state.map
    };
  });

  return {
    label: item.label,
    input: item.input,
    output: item.output,
    scene: scene,
    states: states
  };
}

function makeCases(lines) {
  return CASES.map(function (item) {
    return buildCase(item, lines);
  });
}

export default {
  id: 208,
  slug: 'implement-trie-prefix-tree',
  title: '实现 Trie (前缀树)',
  englishTitle: 'Implement Trie (Prefix Tree)',
  difficulty: '中等',
  tags: ['设计', '字典树', '哈希表', '字符串'],
  example: {
    input: '["Trie","insert","search","search","startsWith","insert","search"]',
    output: '[null,null,true,false,true,null,true]'
  },
  solutions: [
    {
      id: 'array-children',
      num: '01',
      tabLabel: '数组存储',
      tabSmall: 'Trie[26]',
      title: '26 叉数组存储子节点',
      sub: '下标定位字符 / 查找常数最小',
      file: '方法一 / Trie[26]',
      time: 'O(L)',
      space: 'O(26n)',
      idea: '每个节点持有长度 26 的子节点数组，用 ch - \'a\' 直接定位子节点；末尾节点用 isEnd 标记单词结束。',
      speed: 780,
      legend: [
        { kind: 'fwd', label: 'Trie 边' },
        { kind: 'built', label: '新建边' }
      ],
      code: CODE_ARRAY,
      cases: makeCases(LINES_ARRAY)
    },
    {
      id: 'hash-children',
      num: '02',
      tabLabel: '哈希表存储',
      tabSmall: 'HashMap',
      title: '哈希表存储子节点',
      sub: '按需分配子节点 / 稀疏时更省空间',
      file: '方法二 / HashMap',
      time: 'O(L)',
      space: 'O(n)',
      idea: '每个节点用 HashMap 保存字符到子节点的映射，只为实际出现的字符创建节点，空间更省但常数更大。',
      speed: 800,
      legend: [
        { kind: 'fwd', label: 'Trie 边' },
        { kind: 'built', label: '新建边' }
      ],
      code: CODE_MAP,
      cases: makeCases(LINES_MAP)
    }
  ]
};
