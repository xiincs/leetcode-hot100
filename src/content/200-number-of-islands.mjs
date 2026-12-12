const CASES = [
  { label: '示例 1', rows: ['11110', '11010', '11000', '00000'], output: '1' },
  { label: '示例 2', rows: ['11000', '11000', '00100', '00011'], output: '3' },
  { label: '对角不算相邻', rows: ['101', '010', '101'], output: '5' }
];

const CODE_DFS = [
  'class Solution {',
  '    public int numIslands(char[][] grid) {',
  '        int count = 0;',
  '        for (int i = 0; i < grid.length; i++) {',
  '            for (int j = 0; j < grid[0].length; j++) {',
  "                if (grid[i][j] == '1') {",
  '                    count++;',
  '                    dfs(grid, i, j);',
  '                }',
  '            }',
  '        }',
  '        return count;',
  '    }',
  '',
  '    private void dfs(char[][] grid, int i, int j) {',
  '        if (i < 0 || i >= grid.length || j < 0',
  "                || j >= grid[0].length || grid[i][j] == '0') {",
  '            return;',
  '        }',
  "        grid[i][j] = '0';",
  '        dfs(grid, i - 1, j);',
  '        dfs(grid, i + 1, j);',
  '        dfs(grid, i, j - 1);',
  '        dfs(grid, i, j + 1);',
  '    }',
  '}'
];

const CODE_BFS = [
  'class Solution {',
  '    public int numIslands(char[][] grid) {',
  '        int count = 0;',
  '        int m = grid.length, n = grid[0].length;',
  '        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};',
  '        for (int i = 0; i < m; i++) {',
  '            for (int j = 0; j < n; j++) {',
  "                if (grid[i][j] == '0') {",
  '                    continue;',
  '                }',
  '                count++;',
  "                grid[i][j] = '0';",
  '                Queue<int[]> queue = new LinkedList<>();',
  '                queue.offer(new int[]{i, j});',
  '                while (!queue.isEmpty()) {',
  '                    int[] cur = queue.poll();',
  '                    for (int[] d : dirs) {',
  '                        int r = cur[0] + d[0];',
  '                        int c = cur[1] + d[1];',
  '                        if (r < 0 || r >= m || c < 0 || c >= n',
  "                                || grid[r][c] == '0') {",
  '                            continue;',
  '                        }',
  "                        grid[r][c] = '0';",
  '                        queue.offer(new int[]{r, c});',
  '                    }',
  '                }',
  '            }',
  '        }',
  '        return count;',
  '    }',
  '}'
];

function cellId(row, col) {
  return 'r' + row + 'c' + col;
}

function layoutFor(rows, cols) {
  const stepX = cols <= 1 ? 0 : Math.min(11, 58 / (cols - 1));
  const stepY = rows <= 1 ? 0 : Math.min(14, 42 / (rows - 1));
  const startX = 50 - (stepX * (cols - 1)) / 2;
  const startY = 50 - (stepY * (rows - 1)) / 2;
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({ x: startX + stepX * c, y: startY + stepY * r });
    }
  }
  return cells;
}

function inputText(item) {
  return 'grid = ' + JSON.stringify(item.rows);
}

function makeScene(item) {
  const rows = item.rows.length;
  const cols = item.rows[0].length;
  const nodes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      nodes.push({ id: cellId(r, c), value: item.rows[r][c], cell: true });
    }
  }
  return { type: 'array', nodes: nodes, rowLabels: [] };
}

/* ───────────────── 方法一：DFS 递归淹没 ───────────────── */

function buildDfs(item) {
  const grid = item.rows;
  const rows = grid.length;
  const cols = grid[0].length;
  const layout = layoutFor(rows, cols);
  const states = [];
  const sunk = new Set();
  const stack = [];
  const MAX_FRAMES = 6;
  let count = 0;

  const DIRS = [
    { dr: -1, dc: 0, line: 21, name: '上' },
    { dr: 1, dc: 0, line: 22, name: '下' },
    { dr: 0, dc: -1, line: 23, name: '左' },
    { dr: 0, dc: 1, line: 24, name: '右' }
  ];

  function makeNodes(activeId) {
    const nodes = {};
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = cellId(r, c);
        const pos = layout[r * cols + c];
        let state = 'idle';
        if (grid[r][c] === '0') state = 'water';
        else if (activeId === id) state = 'done active';
        else if (sunk.has(id)) state = 'done';
        nodes[id] = { x: pos.x, y: pos.y, state: state };
      }
    }
    return nodes;
  }

  function makeFrames() {
    if (!stack.length) return [];
    const frames = [];
    const shown = stack.slice(-MAX_FRAMES);
    shown.forEach(function (frame, index) {
      const top = index === shown.length - 1;
      const truncated = index === 0 && stack.length > MAX_FRAMES;
      frames.push({
        key: 'f' + frame.r + '-' + frame.c,
        name: 'dfs(' + frame.r + ',' + frame.c + ')',
        sub: top ? '当前层' : (truncated ? '…' : '等待返回'),
        status: top ? 'active' : 'waiting'
      });
    });
    return frames;
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.active),
      edges: [],
      pointers: [],
      frames: options.frames || [],
      hud: options.hud,
      line: options.line,
      explain: options.explain
    });
  }

  function dfs(r, c, entry) {
    const id = cellId(r, c);
    sunk.add(id);
    stack.push({ r: r, c: c });

    if (entry.seed) {
      push({
        active: id,
        frames: makeFrames(),
        hud: { label: '岛屿数 count', value: String(count) },
        line: [6, 7, 8, 20],
        explain: '外层扫描到 (' + r + ',' + c + ') 是未访问的陆地：<code>count = ' + count +
          '</code>，调用 <code>dfs(' + r + ',' + c + ')</code>；进入后先把 <code>grid[' + r + '][' + c +
          ']</code> 置为 "0"（已访问）。'
      });
    } else {
      push({
        active: id,
        frames: makeFrames(),
        hud: { label: '岛屿数 count', value: String(count) },
        line: [entry.line, 20],
        explain: '从 (' + entry.fromR + ',' + entry.fromC + ') 沿「' + entry.name + '」递归到 (' + r + ',' + c +
          ')：是未访问的陆地，先把 <code>grid[' + r + '][' + c + ']</code> 置为 "0"，再继续向四个方向递归。'
      });
    }

    for (let d = 0; d < DIRS.length; d++) {
      const dir = DIRS[d];
      const nr = r + dir.dr;
      const nc = c + dir.dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (grid[nr][nc] === '0' || sunk.has(cellId(nr, nc))) continue;
      dfs(nr, nc, { line: dir.line, name: dir.name, fromR: r, fromC: c });
    }

    stack.pop();
  }

  push({
    hud: { label: '岛屿数 count', value: '0' },
    line: [3, 4, 5],
    explain: '初始化：<code>count = 0</code>，从左上角开始逐格扫描；遇到 "1" 就计数，并调用 <code>dfs</code> 把整座岛淹没。'
  });

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (grid[i][j] !== '1' || sunk.has(cellId(i, j))) continue;
      count++;
      dfs(i, j, { seed: true });
      push({
        hud: { label: '岛屿数 count', value: String(count) },
        line: [9, 10],
        explain: '第 ' + count + ' 座岛屿的 dfs 调用全部返回：与它相连的陆地都已被置为 "0"，外层扫描继续向后。'
      });
    }
  }

  push({
    hud: { label: '结果', value: count + ' 座岛屿' },
    line: [12],
    explain: '双层循环结束，共找到 <code>' + count + '</code> 座岛屿，返回 <code>' + count + '</code>。'
  });

  return states;
}

/* ───────────────── 方法二：BFS 队列扩散 ───────────────── */

function buildBfs(item) {
  const grid = item.rows;
  const rows = grid.length;
  const cols = grid[0].length;
  const layout = layoutFor(rows, cols);
  const states = [];
  const visited = new Set();
  const processed = new Set();
  const queue = [];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const QUEUE_TITLE = '队列 queue（队头 → 队尾）';
  let count = 0;

  function queueMap(freshIds) {
    const entries = queue.map(function (cell, index) {
      const id = cellId(cell.r, cell.c);
      const entry = { key: '(' + cell.r + ',' + cell.c + ')', value: '等待' };
      if (freshIds && freshIds.has(id)) {
        entry.value = '刚入队';
        entry.state = 'fresh';
      } else if (index === 0) {
        entry.value = '队头';
        entry.state = 'hit';
      }
      return entry;
    });
    return { title: QUEUE_TITLE, entries: entries };
  }

  function makeNodes(activeId) {
    const queued = new Set();
    queue.forEach(function (cell) { queued.add(cellId(cell.r, cell.c)); });
    const nodes = {};
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = cellId(r, c);
        const pos = layout[r * cols + c];
        let state = 'idle';
        if (grid[r][c] === '0') state = 'water';
        else if (activeId === id) state = 'done active';
        else if (processed.has(id)) state = 'done';
        else if (queued.has(id)) state = 'ahead';
        nodes[id] = { x: pos.x, y: pos.y, state: state };
      }
    }
    return nodes;
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.active),
      edges: [],
      pointers: [],
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain,
      map: options.map
    });
  }

  push({
    hud: { label: '岛屿数 count', value: '0' },
    line: [3, 4, 5],
    explain: '初始化：<code>count = 0</code>，方向数组 <code>dirs</code> 为 下 / 上 / 右 / 左；逐格扫描网格，队列初始为空。',
    map: { title: QUEUE_TITLE, entries: [] }
  });

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (grid[i][j] === '0' || visited.has(cellId(i, j))) continue;

      count++;
      visited.add(cellId(i, j));
      queue.push({ r: i, c: j });
      const seedFresh = new Set([cellId(i, j)]);

      push({
        active: null,
        hud: { label: '岛屿数 count', value: String(count) },
        line: [8, 11, 12, 13, 14],
        explain: '扫描到 (' + i + ',' + j + ') 是未访问的陆地：<code>count = ' + count +
          '</code>；把它置为 "0" 并入队，开始 BFS 淹没整座岛。',
        map: queueMap(seedFresh)
      });

      while (queue.length) {
        const cur = queue.shift();
        const curId = cellId(cur.r, cur.c);
        processed.add(curId);

        const fresh = [];
        const freshIds = new Set();
        for (let d = 0; d < DIRS.length; d++) {
          const nr = cur.r + DIRS[d][0];
          const nc = cur.c + DIRS[d][1];
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          if (grid[nr][nc] === '0' || visited.has(cellId(nr, nc))) continue;
          visited.add(cellId(nr, nc));
          queue.push({ r: nr, c: nc });
          fresh.push('(' + nr + ',' + nc + ')');
          freshIds.add(cellId(nr, nc));
        }

        push({
          active: curId,
          hud: { label: '岛屿数 count / 队列', value: count + ' / ' + queue.length },
          line: [16, 17, 20, 24, 25],
          explain: fresh.length
            ? '出队 (' + cur.r + ',' + cur.c + ')，检查四个方向：把未访问的陆地 ' + fresh.join('、') +
              ' 置为 "0" 并入队。'
            : '出队 (' + cur.r + ',' + cur.c + ')，四个方向都没有未访问的陆地，队列减少一个。',
          map: queueMap(freshIds)
        });
      }

      push({
        hud: { label: '岛屿数 count', value: String(count) },
        line: [27, 28],
        explain: '队列为空，第 ' + count + ' 座岛屿完全淹没；外层循环继续向后扫描。',
        map: { title: QUEUE_TITLE, entries: [] }
      });
    }
  }

  push({
    hud: { label: '结果', value: count + ' 座岛屿' },
    line: [30],
    explain: '网格扫描完毕，共找到 <code>' + count + '</code> 座岛屿，返回 <code>' + count + '</code>。',
    map: { title: QUEUE_TITLE, entries: [] }
  });

  return states;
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

function makeBfsCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildBfs(item)
  };
}

export default {
  id: 200,
  slug: 'number-of-islands',
  title: '岛屿数量',
  englishTitle: 'Number of Islands',
  difficulty: '中等',
  tags: ['矩阵', '深度优先搜索', '广度优先搜索', '并查集'],
  example: {
    input: 'grid = ["11110","11010","11000","00000"]',
    output: '1'
  },
  solutions: [
    {
      id: 'dfs',
      num: '01',
      tabLabel: 'DFS 递归',
      tabSmall: '遇到陆地就淹没',
      title: '深度优先搜索',
      sub: '递归向四个方向扩散 / 把相连陆地置 "0"',
      file: '方法一 / DFS',
      time: 'O(mn)',
      space: 'O(mn)',
      idea: '扫描网格，遇到 "1" 就计数，并用 dfs 递归地把相连的陆地全部置为 "0"。',
      speed: 850,
      legend: [
        { kind: 'chip fresh', label: '当前递归格' },
        { kind: 'chip done', label: '已淹没' }
      ],
      code: CODE_DFS,
      cases: CASES.map(makeDfsCase)
    },
    {
      id: 'bfs',
      num: '02',
      tabLabel: 'BFS 队列',
      tabSmall: '队列层层扩散',
      title: '广度优先搜索',
      sub: '队列保存待访问陆地 / 一层层向外扩散',
      file: '方法二 / BFS',
      time: 'O(mn)',
      space: 'O(mn)',
      idea: '遇到未访问的陆地就入队，出队时把四个方向未访问的陆地也入队，直到队列为空。',
      speed: 800,
      legend: [
        { kind: 'chip ahead', label: '队列中' },
        { kind: 'chip done', label: '已处理' }
      ],
      code: CODE_BFS,
      cases: CASES.map(makeBfsCase)
    }
  ]
};
