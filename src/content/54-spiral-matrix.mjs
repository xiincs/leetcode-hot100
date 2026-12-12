const CASES = [
  {
    label: '示例 1',
    matrix: [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
    output: '[1,2,3,6,9,8,7,4,5]'
  },
  {
    label: '示例 2',
    matrix: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]],
    output: '[1,2,3,4,8,12,11,10,9,5,6,7]'
  },
  {
    label: '只有一行',
    matrix: [[1, 2, 3, 4]],
    output: '[1,2,3,4]'
  }
];

const CODE_BOUNDARY = [
  'class Solution {',
  '    public List<Integer> spiralOrder(int[][] matrix) {',
  '        List<Integer> res = new ArrayList<>();',
  '        int m = matrix.length, n = matrix[0].length;',
  '        int top = 0, bottom = m - 1;',
  '        int left = 0, right = n - 1;',
  '        while (top <= bottom && left <= right) {',
  '            for (int j = left; j <= right; j++) {',
  '                res.add(matrix[top][j]);',
  '            }',
  '            top++;',
  '            for (int i = top; i <= bottom; i++) {',
  '                res.add(matrix[i][right]);',
  '            }',
  '            right--;',
  '            if (top <= bottom) {',
  '                for (int j = right; j >= left; j--) {',
  '                    res.add(matrix[bottom][j]);',
  '                }',
  '                bottom--;',
  '            }',
  '            if (left <= right) {',
  '                for (int i = bottom; i >= top; i--) {',
  '                    res.add(matrix[i][left]);',
  '                }',
  '                left++;',
  '            }',
  '        }',
  '        return res;',
  '    }',
  '}'
];

const CODE_DIRECTION = [
  'class Solution {',
  '    public List<Integer> spiralOrder(int[][] matrix) {',
  '        List<Integer> res = new ArrayList<>();',
  '        int m = matrix.length, n = matrix[0].length;',
  '        boolean[][] seen = new boolean[m][n];',
  '        int[][] dirs = {{0, 1}, {1, 0}, {0, -1}, {-1, 0}};',
  '        int r = 0, c = 0, d = 0;',
  '        for (int k = 0; k < m * n; k++) {',
  '            res.add(matrix[r][c]);',
  '            seen[r][c] = true;',
  '            int nr = r + dirs[d][0], nc = c + dirs[d][1];',
  '            if (nr < 0 || nr >= m || nc < 0 || nc >= n || seen[nr][nc]) {',
  '                d = (d + 1) % 4;',
  '                nr = r + dirs[d][0];',
  '                nc = c + dirs[d][1];',
  '            }',
  '            r = nr;',
  '            c = nc;',
  '        }',
  '        return res;',
  '    }',
  '}'
];

function cellId(row, col) {
  return 'r' + row + 'c' + col;
}

function layoutFor(rows, cols) {
  const stepX = cols <= 1 ? 0 : Math.min(12.5, 60 / (cols - 1));
  const stepY = rows <= 1 ? 0 : Math.min(18, 54 / (rows - 1));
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
  return 'matrix = ' + JSON.stringify(item.matrix);
}

function makeScene(item) {
  const rows = item.matrix.length;
  const cols = item.matrix[0].length;
  const nodes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      nodes.push({ id: cellId(r, c), value: item.matrix[r][c], cell: true });
    }
  }
  return { type: 'array', nodes: nodes };
}

function matrixContext(item) {
  const matrix = item.matrix;
  const rows = matrix.length;
  const cols = matrix[0].length;
  const layout = layoutFor(rows, cols);
  const seen = new Set();

  function makeNodes(activeId) {
    const nodes = {};
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = cellId(r, c);
        const pos = layout[r * cols + c];
        let state = 'idle';
        if (seen.has(id)) state = 'done';
        if (activeId === id) state = 'done active';
        nodes[id] = { x: pos.x, y: pos.y, state: state };
      }
    }
    return nodes;
  }

  return {
    matrix: matrix,
    rows: rows,
    cols: cols,
    total: rows * cols,
    seen: seen,
    makeNodes: makeNodes
  };
}

function boundaryMap(top, bottom, left, right, active) {
  const entries = [
    { key: 'top', value: String(top) },
    { key: 'bottom', value: String(bottom) },
    { key: 'left', value: String(left) },
    { key: 'right', value: String(right) }
  ];
  entries.forEach(function (entry) {
    if (entry.key === active) entry.state = 'fresh';
  });
  return { title: '边界（闭区间）', entries: entries };
}

/* ───────────────── 方法一：收缩四条边界 ───────────────── */

function buildBoundary(item) {
  const ctx = matrixContext(item);
  const matrix = ctx.matrix;
  const rows = ctx.rows;
  const cols = ctx.cols;
  const states = [];
  const result = [];
  let top = 0;
  let bottom = rows - 1;
  let left = 0;
  let right = cols - 1;

  function ptr(row, col, text) {
    return { key: 'walk', text: text, cls: 'curr', node: cellId(row, col), placement: 'above' };
  }

  function push(options) {
    states.push({
      nodes: ctx.makeNodes(options.active),
      edges: [],
      pointers: options.pointer ? [options.pointer] : [],
      frames: [],
      hud: { label: '已收集', value: ctx.seen.size + ' / ' + ctx.total },
      line: options.line,
      explain: options.explain,
      map: options.map === false ? undefined : boundaryMap(top, bottom, left, right, options.boundary)
    });
  }

  push({
    line: [3, 4, 5, 6],
    boundary: null,
    explain: '初始化结果列表 <code>res</code> 和四条边界：<code>top = 0</code>、<code>bottom = ' +
      (rows - 1) + '</code>、<code>left = 0</code>、<code>right = ' + (cols - 1) +
      '</code>。每一圈按 <b>上 → 右 → 下 → 左</b> 的顺序收集，走完再收缩边界。'
  });

  while (top <= bottom && left <= right) {
    for (let j = left; j <= right; j++) {
      const id = cellId(top, j);
      ctx.seen.add(id);
      result.push(matrix[top][j]);
      push({
        active: id,
        pointer: ptr(top, j, 'j = ' + j),
        line: [8, 9],
        boundary: 'top',
        explain: '上边从左到右：收集 <code>matrix[' + top + '][' + j + '] = ' + matrix[top][j] + '</code>。'
      });
    }

    top++;
    push({
      line: [11],
      boundary: 'top',
      explain: top <= bottom
        ? '上边一行收集完毕，<code>top++</code> 收缩上边界，接下来沿右列向下。'
        : '上边一行收集完毕，<code>top++</code> 后 <code>top &gt; bottom</code>，这一圈只剩一行，后面的边都不会再收集新格子。'
    });

    const rightColEmpty = top > bottom;
    for (let i = top; i <= bottom; i++) {
      const id = cellId(i, right);
      ctx.seen.add(id);
      result.push(matrix[i][right]);
      push({
        active: id,
        pointer: ptr(i, right, 'i = ' + i),
        line: [12, 13],
        boundary: 'right',
        explain: '右列从上到下：收集 <code>matrix[' + i + '][' + right + '] = ' + matrix[i][right] + '</code>。'
      });
    }

    right--;
    push({
      line: [15],
      boundary: 'right',
      explain: rightColEmpty
        ? '右列没有可收集的格子（<code>top &gt; bottom</code>），循环不执行；<code>right--</code> 照常收缩右边界。'
        : '右列收集完毕，<code>right--</code> 收缩右边界，接下来沿底边向左。'
    });

    if (top <= bottom) {
      const bottomEmpty = right < left;
      for (let j = right; j >= left; j--) {
        const id = cellId(bottom, j);
        ctx.seen.add(id);
        result.push(matrix[bottom][j]);
        push({
          active: id,
          pointer: ptr(bottom, j, 'j = ' + j),
          line: [17, 18],
          boundary: 'bottom',
          explain: '底边从右到左：收集 <code>matrix[' + bottom + '][' + j + '] = ' + matrix[bottom][j] + '</code>。'
        });
      }

      bottom--;
      push({
        line: [20],
        boundary: 'bottom',
        explain: bottomEmpty
          ? '底边没有可收集的格子（<code>right &lt; left</code>），循环不执行；<code>bottom--</code> 照常收缩下边界。'
          : '底边收集完毕，<code>bottom--</code> 收缩下边界，接下来沿左列向上。'
      });
    } else {
      push({
        line: [16],
        boundary: 'bottom',
        explain: '此时 <code>top &gt; bottom</code>，底边与已收集的一行重叠，跳过底边，避免重复。'
      });
    }

    if (left <= right) {
      const leftEmpty = bottom < top;
      for (let i = bottom; i >= top; i--) {
        const id = cellId(i, left);
        ctx.seen.add(id);
        result.push(matrix[i][left]);
        push({
          active: id,
          pointer: ptr(i, left, 'i = ' + i),
          line: [23, 24],
          boundary: 'left',
          explain: '左列从下到上：收集 <code>matrix[' + i + '][' + left + '] = ' + matrix[i][left] + '</code>。'
        });
      }

      left++;
      push({
        line: [26],
        boundary: 'left',
        explain: leftEmpty
          ? '左列没有可收集的格子（<code>bottom &lt; top</code>），循环不执行；<code>left++</code> 照常收缩左边界。'
          : '左列收集完毕，<code>left++</code> 收缩左边界，这一圈结束，进入下一圈。'
      });
    } else {
      push({
        line: [22],
        boundary: 'left',
        explain: '此时 <code>left &gt; right</code>，左列与已收集的一列重叠，跳过左列，避免重复。'
      });
    }
  }

  push({
    line: [29],
    map: false,
    explain: '边界相交，遍历结束。按螺旋顺序收集到的结果是 <code>[' + result.join(',') + ']</code>。'
  });

  return states;
}

/* ───────────────── 方法二：方向数组 + 已访问标记 ───────────────── */

function buildDirection(item) {
  const ctx = matrixContext(item);
  const matrix = ctx.matrix;
  const rows = ctx.rows;
  const cols = ctx.cols;
  const total = ctx.total;
  const dirs = [
    { dr: 0, dc: 1, name: '右 →' },
    { dr: 1, dc: 0, name: '下 ↓' },
    { dr: 0, dc: -1, name: '左 ←' },
    { dr: -1, dc: 0, name: '上 ↑' }
  ];
  const states = [];
  const result = [];
  let r = 0;
  let c = 0;
  let d = 0;

  function dirMap(active) {
    const entries = dirs.map(function (dir, index) {
      const entry = { key: String(index), value: dir.name };
      if (index === active) entry.state = 'fresh';
      return entry;
    });
    return { title: '方向 dirs[d]', entries: entries };
  }

  function ptr(text) {
    return { key: 'pos', text: text, cls: 'curr', node: cellId(r, c), placement: 'above' };
  }

  function push(options) {
    states.push({
      nodes: ctx.makeNodes(options.active),
      edges: [],
      pointers: options.pointer ? [options.pointer] : [],
      frames: [],
      hud: { label: '已收集', value: ctx.seen.size + ' / ' + total },
      line: options.line,
      explain: options.explain,
      map: options.map === false ? undefined : dirMap(options.dir)
    });
  }

  push({
    pointer: ptr('(0,0)'),
    dir: d,
    line: [3, 4, 5, 6, 7],
    explain: '初始化：<code>seen</code> 记录已访问格，方向数组 <code>dirs</code> 按 右、下、左、上 排列；从左上角 <code>(0,0)</code>、方向 <code>d = 0</code> 出发。'
  });

  for (let k = 0; k < total; k++) {
    const id = cellId(r, c);
    ctx.seen.add(id);
    result.push(matrix[r][c]);
    push({
      active: id,
      pointer: ptr('(' + r + ',' + c + ')'),
      dir: d,
      line: [8, 9, 10],
      explain: '第 ' + (k + 1) + ' 步：收集 <code>matrix[' + r + '][' + c + '] = ' + matrix[r][c] +
        '</code>，并标记 <code>seen[' + r + '][' + c + '] = true</code>。'
    });

    let nr = r + dirs[d].dr;
    let nc = c + dirs[d].dc;
    const blocked = nr < 0 || nr >= rows || nc < 0 || nc >= cols || ctx.seen.has(cellId(nr, nc));

    if (blocked && k < total - 1) {
      const oldD = d;
      d = (d + 1) % 4;
      nr = r + dirs[d].dr;
      nc = c + dirs[d].dc;
      push({
        active: id,
        pointer: ptr('(' + r + ',' + c + ')'),
        dir: d,
        line: [11, 12, 13, 14, 15],
        explain: '下一格越界或已访问，方向右转 90°：<code>d = (' + oldD + ' + 1) % 4 = ' + d +
          '</code>，改为向' + dirs[d].name + '走。'
      });
    }

    r = nr;
    c = nc;
  }

  push({
    map: false,
    line: [20],
    explain: '收集满 <code>m × n = ' + total + '</code> 个格子，遍历结束，返回 <code>[' + result.join(',') + ']</code>。'
  });

  return states;
}

function makeBoundaryCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildBoundary(item)
  };
}

function makeDirectionCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildDirection(item)
  };
}

export default {
  id: 54,
  slug: 'spiral-matrix',
  title: '螺旋矩阵',
  englishTitle: 'Spiral Matrix',
  difficulty: '中等',
  tags: ['数组', '矩阵', '模拟'],
  example: {
    input: 'matrix = [[1,2,3],[4,5,6],[7,8,9]]',
    output: '[1,2,3,6,9,8,7,4,5]'
  },
  solutions: [
    {
      id: 'boundary',
      num: '01',
      tabLabel: '边界收缩',
      tabSmall: '四条边向内收',
      title: '按层收缩四条边界',
      sub: '上 → 右 → 下 → 左 / 走完一条边就收缩',
      file: '方法一 / 边界收缩',
      time: 'O(mn)',
      space: 'O(1)',
      idea: '维护 top、bottom、left、right 四条边界，按上、右、下、左的顺序收集一圈，再把边界向内收缩。',
      speed: 760,
      legend: [
        { kind: 'chip fresh', label: '当前格' },
        { kind: 'chip done', label: '已收集' }
      ],
      code: CODE_BOUNDARY,
      cases: CASES.map(makeBoundaryCase)
    },
    {
      id: 'direction',
      num: '02',
      tabLabel: '方向模拟',
      tabSmall: '撞墙就右转',
      title: '方向数组模拟行走',
      sub: '越界或已访问 / 右转 90° 继续',
      file: '方法二 / 方向模拟',
      time: 'O(mn)',
      space: 'O(mn)',
      idea: '从左上角出发，按右、下、左、上的方向数组前进；下一格越界或已访问时右转 90°，直到走满 m×n 个格子。',
      speed: 700,
      legend: [
        { kind: 'chip fresh', label: '当前格' },
        { kind: 'chip done', label: '已访问' }
      ],
      code: CODE_DIRECTION,
      cases: CASES.map(makeDirectionCase)
    }
  ]
};
