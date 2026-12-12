const CASES = [
  {
    label: '示例 1',
    rows: 5,
    output: '[[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1]]'
  },
  {
    label: '示例 2',
    rows: 1,
    output: '[[1]]'
  }
];

const CODE_DP = [
  'class Solution {',
  '    public List<List<Integer>> generate(int numRows) {',
  '        List<List<Integer>> triangle = new ArrayList<>();',
  '        for (int i = 0; i < numRows; i++) {',
  '            List<Integer> row = new ArrayList<>();',
  '            for (int j = 0; j <= i; j++) {',
  '                if (j == 0 || j == i) {',
  '                    row.add(1);',
  '                } else {',
  '                    row.add(triangle.get(i - 1).get(j - 1) + triangle.get(i - 1).get(j));',
  '                }',
  '            }',
  '            triangle.add(row);',
  '        }',
  '        return triangle;',
  '    }',
  '}'
];

const CODE_COMB = [
  'class Solution {',
  '    public List<List<Integer>> generate(int numRows) {',
  '        List<List<Integer>> triangle = new ArrayList<>();',
  '        for (int i = 0; i < numRows; i++) {',
  '            List<Integer> row = new ArrayList<>();',
  '            long value = 1;',
  '            for (int j = 0; j <= i; j++) {',
  '                if (j > 0) {',
  '                    value = value * (i - j + 1) / j;',
  '                }',
  '                row.add((int) value);',
  '            }',
  '            triangle.add(row);',
  '        }',
  '        return triangle;',
  '    }',
  '}'
];

function pascal(rows) {
  const tri = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let k = 0; k <= r; k++) {
      if (k === 0 || k === r) row.push(1);
      else row.push(tri[r - 1][k - 1] + tri[r - 1][k]);
    }
    tri.push(row);
  }
  return tri;
}

function layoutFor(rows) {
  if (rows <= 1) return [{ y: 46, xs: [50] }];
  const stepX = Math.min(13, 64 / (rows - 1));
  const yStart = rows >= 6 ? 17 : 21;
  const yEnd = rows >= 6 ? 81 : 79;
  const stepY = (yEnd - yStart) / (rows - 1);
  const layout = [];
  for (let r = 0; r < rows; r++) {
    const count = r + 1;
    const width = stepX * (count - 1);
    const start = 50 - width / 2;
    const xs = [];
    for (let k = 0; k < count; k++) xs.push(start + stepX * k);
    layout.push({ y: yStart + stepY * r, xs: xs });
  }
  return layout;
}

function inputText(item) {
  return 'numRows = ' + item.rows;
}

function nodeId(r, k) {
  return 'r' + r + 'c' + k;
}

function makeScene(rows) {
  const tri = pascal(rows);
  const nodes = [];
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k <= r; k++) {
      nodes.push({ id: nodeId(r, k), value: tri[r][k], cell: true });
    }
  }
  return { type: 'array', nodes: nodes };
}

function createTriangle(rows) {
  const tri = pascal(rows);
  const layout = layoutFor(rows);
  const done = new Set();

  function makeNodes(classes) {
    const nodes = {};
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k <= r; k++) {
        const id = nodeId(r, k);
        nodes[id] = { x: layout[r].xs[k], y: layout[r].y, state: classes[id] || 'is-hidden' };
      }
    }
    return nodes;
  }

  function doneClasses() {
    const out = {};
    done.forEach(function (id) { out[id] = 'done'; });
    return out;
  }

  function push(states, opts) {
    states.push({
      nodes: makeNodes(opts.classes),
      edges: [],
      pointers: opts.pointers || [],
      frames: [],
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  function allDoneClasses() {
    const out = {};
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k <= r; k++) out[nodeId(r, k)] = 'done';
    }
    for (let k = 0; k < rows; k++) out[nodeId(rows - 1, k)] = 'done new-head';
    return out;
  }

  return {
    rows: rows,
    tri: tri,
    done: done,
    doneClasses: doneClasses,
    push: push,
    allDoneClasses: allDoneClasses
  };
}

/* ───────────────── 方法一：逐行用上一行相邻两数相加 ───────────────── */

function buildDp(item) {
  const ctx = createTriangle(item.rows);
  const rows = ctx.rows;
  const tri = ctx.tri;
  const states = [];

  ctx.push(states, {
    classes: {},
    hud: { label: '已生成', value: '0 / ' + rows + ' 行' },
    line: [3],
    explain: '创建结果列表 <code>triangle</code>，准备按行生成杨辉三角的前 ' + rows + ' 行。每个数由上一行相邻两数相加得到。'
  });

  for (let r = 0; r < rows; r++) {
    ctx.push(states, {
      classes: ctx.doneClasses(),
      hud: { label: '第 ' + r + ' 行', value: '共 ' + (r + 1) + ' 个数' },
      line: [4, 5],
      explain: '开始生成第 ' + r + ' 行：新建 <code>row</code>，这一行共有 ' + (r + 1) + ' 个数，两端固定为 1。'
    });

    for (let k = 0; k <= r; k++) {
      const classes = ctx.doneClasses();
      const id = nodeId(r, k);
      classes[id] = 'new-head';

      if (k === 0 || k === r) {
        ctx.push(states, {
          classes: classes,
          pointers: [{ key: 'j', text: 'j = ' + k, cls: 'curr', node: id }],
          hud: { label: 'row[' + k + ']', value: '1' },
          line: [7, 8],
          explain: '第 ' + r + ' 行第 ' + k + ' 个数位于' + (k === 0 ? '行首' : '行尾') + '，固定为 1。'
        });
      } else {
        classes[nodeId(r - 1, k - 1)] = 'active';
        classes[nodeId(r - 1, k)] = 'ahead';
        ctx.push(states, {
          classes: classes,
          pointers: [{ key: 'j', text: 'j = ' + k, cls: 'curr', node: id }],
          hud: { label: 'row[' + k + ']', value: String(tri[r][k]) },
          line: [9, 10],
          explain: '左上 <code>' + tri[r - 1][k - 1] + '</code> + 右上 <code>' + tri[r - 1][k] +
            '</code> = <code>' + tri[r][k] + '</code>：这就是第 ' + r + ' 行第 ' + k + ' 个数。'
        });
      }
      ctx.done.add(id);
    }

    ctx.push(states, {
      classes: ctx.doneClasses(),
      hud: { label: '已完成', value: (r + 1) + ' / ' + rows + ' 行' },
      line: [13],
      explain: '第 ' + r + ' 行构造完成，加入 <code>triangle</code>。' + (r + 1 < rows ? '继续下一行。' : '')
    });
  }

  ctx.push(states, {
    classes: ctx.allDoneClasses(),
    hud: { label: '答案', value: rows + ' 行' },
    line: [15],
    explain: '所有行生成完毕，返回 <code>triangle</code>：共 ' + rows + ' 行，最后一行为 [' + tri[rows - 1].join(', ') + ']。'
  });

  return states;
}

/* ───────────────── 方法二：组合数公式按行递推 ───────────────── */

function buildComb(item) {
  const ctx = createTriangle(item.rows);
  const rows = ctx.rows;
  const tri = ctx.tri;
  const states = [];

  ctx.push(states, {
    classes: {},
    hud: { label: '已生成', value: '0 / ' + rows + ' 行' },
    line: [3],
    explain: '第 <code>i</code> 行第 <code>j</code> 个数就是组合数 <code>C(i, j)</code>。逐行用乘除递推，直接从行首的 1 推出整行。'
  });

  for (let r = 0; r < rows; r++) {
    ctx.push(states, {
      classes: ctx.doneClasses(),
      hud: { label: '第 ' + r + ' 行', value: 'C(' + r + ', 0) 起' },
      line: [4, 5, 6],
      explain: '开始第 ' + r + ' 行：先把组合数初值设为 <code>value = 1</code>，再沿这一行逐个递推。'
    });

    for (let k = 0; k <= r; k++) {
      const classes = ctx.doneClasses();
      const id = nodeId(r, k);
      classes[id] = 'new-head';
      if (k > 0) classes[nodeId(r, k - 1)] = 'active';

      let line;
      let explain;
      if (k === 0) {
        line = [7, 11];
        explain = '行首固定为 <code>C(' + r + ', 0) = 1</code>。';
      } else {
        line = [8, 9, 11];
        explain = '<code>C(' + r + ',' + k + ') = C(' + r + ',' + (k - 1) + ') × (' + r + ' - ' + k + ' + 1) / ' + k +
          ' = ' + tri[r][k - 1] + ' × ' + (r - k + 1) + ' / ' + k + ' = ' + tri[r][k] + '</code>。';
      }

      ctx.push(states, {
        classes: classes,
        pointers: [{ key: 'j', text: 'j = ' + k, cls: 'curr', node: id }],
        hud: { label: 'C(' + r + ', ' + k + ')', value: String(tri[r][k]) },
        line: line,
        explain: explain
      });
      ctx.done.add(id);
    }

    ctx.push(states, {
      classes: ctx.doneClasses(),
      hud: { label: '已完成', value: (r + 1) + ' / ' + rows + ' 行' },
      line: [13],
      explain: '第 ' + r + ' 行的组合数全部求出，加入 <code>triangle</code>。' + (r + 1 < rows ? '继续下一行。' : '')
    });
  }

  ctx.push(states, {
    classes: ctx.allDoneClasses(),
    hud: { label: '答案', value: rows + ' 行' },
    line: [15],
    explain: '所有行生成完毕，返回 <code>triangle</code>：共 ' + rows + ' 行，最后一行为 [' + tri[rows - 1].join(', ') + ']。'
  });

  return states;
}

function makeDpCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item.rows),
    states: buildDp(item)
  };
}

function makeCombCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item.rows),
    states: buildComb(item)
  };
}

export default {
  id: 118,
  slug: 'pascals-triangle',
  title: '杨辉三角',
  englishTitle: "Pascal's Triangle",
  difficulty: '简单',
  tags: ['数组', '动态规划'],
  example: {
    input: 'numRows = 5',
    output: '[[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1]]'
  },
  solutions: [
    {
      id: 'row-dp',
      num: '01',
      tabLabel: '逐行递推',
      tabSmall: '上一行相加',
      title: '逐行构造杨辉三角',
      sub: '两端为 1 / 中间由上一行相加',
      file: '方法一 / 逐行递推',
      time: 'O(n²)',
      space: 'O(n²)',
      idea: '第 i 行首尾固定为 1，中间每个数等于上一行相邻两数之和。',
      speed: 820,
      legend: [
        { kind: 'chip hit', label: '上一行两数' },
        { kind: 'chip fresh', label: '本行新数' }
      ],
      code: CODE_DP,
      cases: CASES.map(makeDpCase)
    },
    {
      id: 'combination',
      num: '02',
      tabLabel: '组合数',
      tabSmall: 'C(i, j)',
      title: '组合数公式逐项求值',
      sub: 'C(i, j) = C(i, j-1) × (i-j+1) / j',
      file: '方法二 / 组合数',
      time: 'O(n²)',
      space: 'O(1)',
      idea: '第 i 行第 j 个数就是组合数 C(i, j)；从行首的 1 出发，用乘除递推相邻项。',
      speed: 880,
      legend: [
        { kind: 'chip hit', label: '同行前一个数' },
        { kind: 'chip fresh', label: '本行新数' }
      ],
      code: CODE_COMB,
      cases: CASES.map(makeCombCase)
    }
  ]
};
