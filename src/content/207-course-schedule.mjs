const CASES = [
  {
    label: '示例 1',
    n: 2,
    pairs: [[1, 0]],
    edges: [[0, 1]],
    rev: [],
    output: 'true',
    pos: { 0: [33, 50], 1: [67, 50] }
  },
  {
    label: '示例 2',
    n: 2,
    pairs: [[1, 0], [0, 1]],
    edges: [[0, 1], [1, 0]],
    rev: ['1->0'],
    output: 'false',
    pos: { 0: [33, 46], 1: [67, 46] }
  },
  {
    label: '菱形依赖',
    n: 4,
    pairs: [[1, 0], [2, 0], [3, 1], [3, 2]],
    edges: [[0, 1], [0, 2], [1, 3], [2, 3]],
    rev: [],
    output: 'true',
    pos: { 0: [16, 50], 1: [41, 25], 2: [41, 71], 3: [66, 50] }
  }
];

const KAHN_CODE = [
  'class Solution {',
  '    public boolean canFinish(int numCourses, int[][] prerequisites) {',
  '        List<List<Integer>> g = new ArrayList<>();',
  '        for (int i = 0; i < numCourses; i++) g.add(new ArrayList<>());',
  '        int[] indeg = new int[numCourses];',
  '        for (int[] p : prerequisites) {',
  '            g.get(p[1]).add(p[0]);',
  '            indeg[p[0]]++;',
  '        }',
  '        Queue<Integer> queue = new LinkedList<>();',
  '        for (int i = 0; i < numCourses; i++) {',
  '            if (indeg[i] == 0) queue.offer(i);',
  '        }',
  '        int learned = 0;',
  '        while (!queue.isEmpty()) {',
  '            int cur = queue.poll();',
  '            learned++;',
  '            for (int next : g.get(cur)) {',
  '                if (--indeg[next] == 0) {',
  '                    queue.offer(next);',
  '                }',
  '            }',
  '        }',
  '        return learned == numCourses;',
  '    }',
  '}'
];

const DFS_CODE = [
  'class Solution {',
  '    private List<List<Integer>> g;',
  '    // state：0 = 未访问，1 = 访问中，2 = 已完成',
  '    private int[] state;',
  '',
  '    public boolean canFinish(int numCourses, int[][] prerequisites) {',
  '        g = new ArrayList<>();',
  '        for (int i = 0; i < numCourses; i++) g.add(new ArrayList<>());',
  '        for (int[] p : prerequisites) {',
  '            g.get(p[1]).add(p[0]);',
  '        }',
  '        state = new int[numCourses];',
  '        for (int i = 0; i < numCourses; i++) {',
  '            if (!dfs(i)) return false;',
  '        }',
  '        return true;',
  '    }',
  '',
  '    private boolean dfs(int u) {',
  '        if (state[u] == 1) return false;',
  '        if (state[u] == 2) return true;',
  '        state[u] = 1;',
  '        for (int v : g.get(u)) {',
  '            if (!dfs(v)) return false;',
  '        }',
  '        state[u] = 2;',
  '        return true;',
  '    }',
  '}'
];

function inputText(item) {
  return 'numCourses = ' + item.n + ', prerequisites = ' + JSON.stringify(item.pairs);
}

function makeScene(item) {
  const nodes = [];
  for (let i = 0; i < item.n; i++) {
    nodes.push({ id: 'c' + i, value: i });
  }
  return { type: 'linked-list', nodes: nodes, rowLabels: [] };
}

/* ───────────────── 方法一：Kahn 算法（BFS 拓扑排序） ───────────────── */

function buildKahn(item) {
  const n = item.n;
  const pos = item.pos;
  const states = [];
  const g = [];
  for (let i = 0; i < n; i++) g.push([]);
  const indeg = [];
  for (let i = 0; i < n; i++) indeg.push(0);
  const shownEdges = [];
  const queue = [];
  const queued = new Set();
  const processed = new Set();
  const satisfied = new Set();
  let learned = 0;

  function makeNodes(active) {
    const nodes = {};
    for (let i = 0; i < n; i++) {
      let cls = 'idle';
      if (active != null && i === active) cls = 'active';
      else if (processed.has(i)) cls = 'done';
      else if (queued.has(i)) cls = 'ahead';
      nodes['c' + i] = { x: pos[i][0], y: pos[i][1], state: cls };
    }
    return nodes;
  }

  function makeEdges() {
    return shownEdges.map(function (edge) {
      const key = edge[0] + '->' + edge[1];
      let kind = 'fwd';
      if (satisfied.has(key)) kind = 'built';
      if (item.rev.indexOf(key) !== -1) kind = 'rev';
      return { from: 'c' + edge[0], to: 'c' + edge[1], kind: kind };
    });
  }

  function makeFrames() {
    return queue.map(function (course, index) {
      return {
        key: 'q' + course,
        name: '课程 ' + course,
        sub: index === 0 ? '队头' : '等待',
        status: index === 0 ? 'active' : 'waiting'
      };
    });
  }

  function makeMap(hit, fresh) {
    const entries = [];
    for (let i = 0; i < n; i++) {
      const entry = { key: '课程' + i, value: String(indeg[i]) };
      if (fresh != null && i === fresh) entry.state = 'fresh';
      else if (hit != null && i === hit) entry.state = 'hit';
      entries.push(entry);
    }
    return { title: '入度表 indeg（课程 → 剩余先修数）', entries: entries };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.active),
      edges: makeEdges(),
      pointers: [],
      frames: makeFrames(),
      hud: opts.hud || { label: '已学完', value: learned + ' / ' + n },
      line: opts.line,
      explain: opts.explain,
      map: makeMap(opts.hit, opts.fresh)
    });
  }

  push({
    line: [3, 4, 5],
    explain: '初始化：<code>g</code> 是邻接表（先修 → 后继），<code>indeg</code> 记录每门课程还缺几门先修。先修对 <code>[a, b]</code> 会连边 <code>b → a</code>。'
  });

  item.edges.forEach(function (edge) {
    const u = edge[0];
    const v = edge[1];
    g[u].push(v);
    indeg[v]++;
    shownEdges.push(edge);
    push({
      line: [6, 7, 8],
      hit: v,
      explain: '先修对 <code>[' + v + ', ' + u + ']</code>：课程 ' + v + ' 依赖课程 ' + u + '，把 <code>' + u + ' → ' + v + '</code> 加入邻接表，课程 ' + v + ' 的入度变为 ' + indeg[v] + '。'
    });
  });

  const zero = [];
  for (let i = 0; i < n; i++) {
    if (indeg[i] === 0) zero.push(i);
  }
  zero.forEach(function (course) {
    queue.push(course);
    queued.add(course);
  });

  if (zero.length) {
    push({
      line: [10, 11, 12],
      explain: '扫描入度表：课程 ' + zero.join('、') + ' 的入度为 0，没有未满足的先修，全部入队，作为拓扑排序的起点。'
    });
  } else {
    push({
      line: [10, 11, 12],
      explain: '扫描入度表：所有课程的入度都大于 0，没有任何课程能直接开始学，队列为空。'
    });
  }

  while (queue.length) {
    const cur = queue.shift();
    queued.delete(cur);
    processed.add(cur);
    learned++;

    push({
      active: cur,
      line: [15, 16, 17],
      explain: '课程 ' + cur + ' 出队：它的先修已经全部满足，可以学习，已学完课程数变为 ' + learned + '。下面检查它解锁的后继。'
    });

    g[cur].forEach(function (next) {
      indeg[next]--;
      satisfied.add(cur + '->' + next);
      const before = indeg[next] + 1;
      let fresh = null;
      if (indeg[next] === 0) {
        queue.push(next);
        queued.add(next);
        fresh = next;
      }
      push({
        active: cur,
        hit: indeg[next] > 0 ? next : null,
        fresh: fresh,
        line: indeg[next] === 0 ? [18, 19, 20] : [18, 19],
        explain: '课程 ' + cur + ' 学完，课程 ' + next + ' 少了一门先修：<code>indeg[' + next + '] = ' + before + ' - 1 = ' + indeg[next] + '</code>' +
          (indeg[next] === 0
            ? '，入度归零，课程 ' + next + ' 入队。'
            : '，还大于 0，继续等待。')
      });
    });
  }

  if (learned === n) {
    push({
      line: [24],
      hud: { label: '结果', value: 'true' },
      explain: '队列为空，' + n + ' 门课程全部学完：依赖图可以被拓扑排序，说明没有环，返回 <code>true</code>。'
    });
  } else {
    push({
      line: [24],
      hud: { label: '结果', value: 'false' },
      explain: '队列为空，但只学完了 ' + learned + ' / ' + n + ' 门课程：剩余课程的入度永远无法归零（它们互相依赖成环），返回 <code>false</code>。'
    });
  }

  return states;
}

/* ───────────────── 方法二：DFS 三色标记判环 ───────────────── */

function buildDfs(item) {
  const n = item.n;
  const pos = item.pos;
  const states = [];
  const g = [];
  for (let i = 0; i < n; i++) g.push([]);
  item.edges.forEach(function (edge) {
    g[edge[0]].push(edge[1]);
  });
  const colors = [];
  for (let i = 0; i < n; i++) colors.push(0);
  const stack = [];
  let doneCount = 0;
  let cycleAt = null;

  function makeNodes() {
    const nodes = {};
    for (let i = 0; i < n; i++) {
      let cls = 'idle';
      if (colors[i] === 1) cls = 'active';
      else if (colors[i] === 2) cls = 'done';
      nodes['c' + i] = { x: pos[i][0], y: pos[i][1], state: cls };
    }
    return nodes;
  }

  function makeEdges() {
    return item.edges.map(function (edge) {
      const key = edge[0] + '->' + edge[1];
      return {
        from: 'c' + edge[0],
        to: 'c' + edge[1],
        kind: item.rev.indexOf(key) !== -1 ? 'rev' : 'fwd'
      };
    });
  }

  function makeFrames(highlight, topSub) {
    return stack.map(function (course, index) {
      const isTop = index === stack.length - 1;
      let status = 'waiting';
      let sub = '等待返回';
      if (isTop) {
        status = 'active';
        sub = topSub || '访问中';
      } else if (highlight != null && highlight === course) {
        status = 'base';
        sub = '成环点';
      } else if (index === stack.length - 2) {
        sub = '→ ' + stack[index + 1];
      }
      return { key: 'f' + course, name: 'dfs(' + course + ')', sub: sub, status: status };
    });
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(),
      edges: makeEdges(),
      pointers: [],
      frames: makeFrames(opts.highlight, opts.topSub),
      hud: opts.hud || { label: '已完成', value: doneCount + ' / ' + n },
      line: opts.line,
      explain: opts.explain
    });
  }

  push({
    line: [7, 8, 9, 10, 11, 12],
    explain: '建图：先修对 <code>[a, b]</code> 连有向边 <code>b → a</code>。state 数组初始全为 0：0 = 未访问，1 = 访问中（在当前递归路径上），2 = 已完成。'
  });

  function visit(u, from) {
    if (colors[u] === 1) {
      cycleAt = u;
      push({
        line: [20],
        highlight: u,
        topSub: '检测到环',
        hud: { label: '结果', value: 'false' },
        explain: '处理依赖边时再次遇到课程 ' + u + '，而它的 state 仍为 1：它就在当前递归栈里，却又被指回来，说明依赖成环，<code>dfs(' + u + ')</code> 返回 <code>false</code>。'
      });
      return false;
    }
    if (colors[u] === 2) {
      push({
        line: [21],
        topSub: '→ ' + u,
        explain: '课程 ' + u + ' 的 state = 2（已完成）：它的依赖关系早已验证过，直接返回 <code>true</code>，无需重复搜索。'
      });
      return true;
    }

    colors[u] = 1;
    stack.push(u);
    push({
      line: from == null ? [13, 14, 22] : [22, 24],
      explain: from == null
        ? '外层循环调用 <code>dfs(' + u + ')</code>：课程 ' + u + ' 未访问，标记为访问中（灰）并压入递归栈。'
        : '沿依赖边 <code>' + from + ' → ' + u + '</code> 深入 <code>dfs(' + u + ')</code>：课程 ' + u + ' 未访问，标记为访问中（灰）并压栈。'
    });

    for (let i = 0; i < g[u].length; i++) {
      if (!visit(g[u][i], u)) return false;
    }

    colors[u] = 2;
    stack.pop();
    doneCount++;
    push({
      line: [26, 27],
      explain: '课程 ' + u + ' 的所有后继都检查完毕且没有发现环：标记为已完成（黑），出栈，回到上一层。'
    });
    return true;
  }

  for (let i = 0; i < n; i++) {
    if (colors[i] !== 0) continue;
    if (!visit(i, null)) {
      push({
        line: [14, 24],
        highlight: cycleAt,
        topSub: '返回 false',
        hud: { label: '结果', value: 'false' },
        explain: '<code>false</code> 一路上传，外层 <code>canFinish</code> 立即返回 <code>false</code>：存在循环依赖，这些课程永远无法学完。'
      });
      return states;
    }
  }

  push({
    line: [16],
    hud: { label: '结果', value: 'true' },
    explain: '所有课程都完成了 DFS 检查，从未遇到「访问中 → 访问中」的后向边，依赖图无环，返回 <code>true</code>。'
  });

  return states;
}

function makeKahnCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildKahn(item)
  };
}

function makeDfsCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildDfs(item)
  };
}

export default {
  id: 207,
  slug: 'course-schedule',
  title: '课程表',
  englishTitle: 'Course Schedule',
  difficulty: '中等',
  tags: ['深度优先搜索', '广度优先搜索', '图', '拓扑排序'],
  example: {
    input: 'numCourses = 2, prerequisites = [[1,0]]',
    output: 'true'
  },
  solutions: [
    {
      id: 'kahn',
      num: '01',
      tabLabel: '拓扑排序',
      tabSmall: 'BFS 入度',
      title: 'Kahn 算法（BFS 拓扑排序）',
      sub: '统计入度 / 入度为 0 的课程入队',
      file: '方法一 / Kahn',
      time: 'O(V + E)',
      space: 'O(V + E)',
      idea: '不断取出入度为 0 的课程，把它的后继入度减 1；能学完全部课程则无环。',
      speed: 950,
      legend: [
        { kind: 'fwd', label: '依赖边' },
        { kind: 'built', label: '已满足' },
        { kind: 'rev', label: '成环依赖' },
        { kind: 'chip ahead', label: '队列中' }
      ],
      code: KAHN_CODE,
      cases: CASES.map(makeKahnCase)
    },
    {
      id: 'dfs',
      num: '02',
      tabLabel: 'DFS 三色标记',
      tabSmall: '递归判环',
      title: 'DFS 三色标记判环',
      sub: '访问中遇到访问中 / 说明依赖成环',
      file: '方法二 / DFS',
      time: 'O(V + E)',
      space: 'O(V + E)',
      idea: '用 0 / 1 / 2 标记未访问、访问中、已完成；DFS 遇到访问中的节点即说明成环。',
      speed: 1000,
      legend: [
        { kind: 'fwd', label: '依赖边' },
        { kind: 'rev', label: '成环依赖' }
      ],
      code: DFS_CODE,
      cases: CASES.map(makeDfsCase)
    }
  ]
};
