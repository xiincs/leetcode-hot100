const Y = 46;
const NULL_X = 93;

const CASES = [
  { label: '示例 1', s: '(()', output: '2' },
  { label: '示例 2', s: ')()())', output: '4' },
  { label: '两组相连', s: '()(())', output: '6' }
];

const CODE_STACK = [
  'class Solution {',
  '    public int longestValidParentheses(String s) {',
  '        Deque<Integer> stack = new ArrayDeque<>();',
  '        stack.push(-1);',
  '        int max = 0;',
  '        for (int i = 0; i < s.length(); i++) {',
  '            if (s.charAt(i) == \'(\') {',
  '                stack.push(i);',
  '            } else {',
  '                stack.pop();',
  '                if (stack.isEmpty()) {',
  '                    stack.push(i);',
  '                } else {',
  '                    max = Math.max(max, i - stack.peek());',
  '                }',
  '            }',
  '        }',
  '        return max;',
  '    }',
  '}'
];

const CODE_DP = [
  'class Solution {',
  '    public int longestValidParentheses(String s) {',
  '        int n = s.length();',
  '        int[] dp = new int[n];',
  '        int max = 0;',
  '        for (int i = 1; i < n; i++) {',
  '            if (s.charAt(i) != \')\') continue;',
  '            if (s.charAt(i - 1) == \'(\') {',
  '                int before = i >= 2 ? dp[i - 2] : 0;',
  '                dp[i] = before + 2;',
  '            } else {',
  '                int prev = dp[i - 1];',
  '                int open = i - prev - 1;',
  '                if (open >= 0 && s.charAt(open) == \'(\') {',
  '                    int before = open >= 1 ? dp[open - 1] : 0;',
  '                    dp[i] = prev + 2 + before;',
  '                }',
  '            }',
  '            max = Math.max(max, dp[i]);',
  '        }',
  '        return max;',
  '    }',
  '}'
];

function xsFor(count) {
  if (count <= 1) return [50];
  const step = Math.min(9.5, 60 / (count - 1));
  const spread = step * (count - 1);
  const start = 50 - spread / 2;
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(start + step * i);
  return xs;
}

function inputText(item) {
  return 's = "' + item.s + '"';
}

function makeScene(item) {
  return {
    type: 'array',
    nodes: item.s.split('').map(function (ch, index) {
      return { id: 'c' + index, value: ch, index: index, cell: true };
    }),
    rowLabels: []
  };
}

/* ───────────────── 方法一：栈 + 哨兵 ───────────────── */

function buildStack(item) {
  const s = item.s;
  const n = s.length;
  const xs = xsFor(n);
  const stack = [-1];
  const states = [];
  let max = 0;
  let bestStart = -1;
  let bestEnd = -1;

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      nodes['c' + k] = { x: xs[k], y: Y, state: (classes && classes[k]) || 'idle' };
    }
    return nodes;
  }

  function classesAt(i) {
    const classes = {};
    if (bestStart >= 0) {
      for (let k = bestStart; k <= bestEnd; k++) classes[k] = 'done';
    }
    if (i != null) classes[i] = 'active';
    return classes;
  }

  function ptr(index) {
    if (index == null) {
      return {
        key: 'i',
        text: 'i = ' + n,
        cls: 'curr',
        node: null,
        unboundX: NULL_X,
        yRef: 'c' + (n - 1)
      };
    }
    return { key: 'i', text: 'i = ' + index, cls: 'curr', node: 'c' + index };
  }

  function mapData(freshIndex, hitIndex) {
    const entries = stack.map(function (index) {
      const entry = {
        key: String(index),
        value: index === -1 ? '哨兵' : s.charAt(index)
      };
      if (freshIndex != null && index === freshIndex) entry.state = 'fresh';
      else if (hitIndex != null && index === hitIndex) entry.state = 'hit';
      return entry;
    });
    return { title: '栈 stack（底 → 顶）', entries: entries };
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.classes),
      edges: [],
      pointers: options.pointers,
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain,
      map: options.map
    });
  }

  push({
    classes: classesAt(0),
    pointers: [ptr(0)],
    hud: { label: '最长有效长度', value: '0' },
    line: [3, 4, 5],
    map: mapData(null, null),
    explain: '初始化：栈里先压入哨兵 <code>-1</code>，表示最后一个未匹配位置；<code>max</code> 记录当前最长有效长度。'
  });

  for (let i = 0; i < n; i++) {
    if (s.charAt(i) === '(') {
      stack.push(i);
      push({
        classes: classesAt(i),
        pointers: [ptr(i)],
        hud: { label: '最长有效长度', value: String(max) },
        line: [7, 8],
        map: mapData(i, null),
        explain: 'i = ' + i + '：<code>s[' + i + '] = "("</code>，左括号等待配对，把下标 ' + i + ' 压入栈顶。'
      });
      continue;
    }

    stack.pop();

    if (stack.length === 0) {
      stack.push(i);
      push({
        classes: classesAt(i),
        pointers: [ptr(i)],
        hud: { label: '最长有效长度', value: String(max) },
        line: [10, 11, 12],
        map: mapData(i, null),
        explain: 'i = ' + i + '：<code>s[' + i + '] = ")"</code>，弹出栈顶后栈空了，说明它前面没有可配对的左括号，把 ' + i + ' 作为新的哨兵。'
      });
      continue;
    }

    const anchor = stack[stack.length - 1];
    const len = i - anchor;
    const improved = len > max;
    if (improved) {
      max = len;
      bestStart = anchor + 1;
      bestEnd = i;
    }

    push({
      classes: classesAt(i),
      pointers: [ptr(i)],
      hud: { label: '最长有效长度', value: String(max) },
      line: [10, 14],
      map: mapData(null, anchor),
      explain: 'i = ' + i + '：<code>s[' + i + '] = ")"</code> 与栈顶的左括号配对并弹出，新栈顶是 ' +
        (anchor === -1 ? '哨兵 <code>-1</code>' : '下标 ' + anchor) + '，当前有效长度 = ' + i + ' - (' + anchor + ') = ' + len +
        (improved ? '，刷新 <code>max = ' + max + '</code>。' : '，没有超过当前 max。')
    });
  }

  const finalClasses = {};
  if (max > 0) {
    for (let k = bestStart; k <= bestEnd; k++) finalClasses[k] = 'done';
    finalClasses[bestEnd] = 'done new-head';
  }

  push({
    classes: finalClasses,
    pointers: [ptr(null)],
    hud: { label: '答案', value: String(max) },
    line: [18],
    map: mapData(null, null),
    explain: max > 0
      ? '遍历结束，最长有效括号子串是下标 ' + bestStart + ' ~ ' + bestEnd + '，长度为 <code>' + max + '</code>。'
      : '遍历结束，没有出现任何连续的有效括号子串，最长长度为 <code>0</code>。'
  });

  return states;
}

/* ───────────────── 方法二：动态规划 ───────────────── */

function buildDp(item) {
  const s = item.s;
  const n = s.length;
  const xs = xsFor(n);
  const dp = new Array(n).fill(0);
  const states = [];
  let max = 0;
  let bestStart = -1;
  let bestEnd = -1;

  function makeNodes(classes) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      nodes['c' + k] = { x: xs[k], y: Y, state: (classes && classes[k]) || 'idle' };
    }
    return nodes;
  }

  function ptr(index) {
    if (index == null) {
      return {
        key: 'i',
        text: 'i = ' + n,
        cls: 'curr',
        node: null,
        unboundX: NULL_X,
        yRef: 'c' + (n - 1)
      };
    }
    return { key: 'i', text: 'i = ' + index, cls: 'curr', node: 'c' + index };
  }

  function dpEntries(hitIndex, freshIndex) {
    const entries = [];
    for (let k = 0; k < n; k++) {
      const entry = { key: 'dp[' + k + ']', value: String(dp[k]) };
      if (hitIndex != null && hitIndex === k) entry.state = 'hit';
      else if (freshIndex != null && freshIndex === k) entry.state = 'fresh';
      entries.push(entry);
    }
    return { title: 'dp 数组（以 i 结尾的最长有效括号长度）', entries: entries };
  }

  function segmentClasses(start, end) {
    const classes = {};
    for (let k = start; k <= end; k++) classes[k] = 'done';
    classes[end] = 'done active';
    return classes;
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.classes),
      edges: [],
      pointers: options.pointers,
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain,
      map: options.map
    });
  }

  push({
    classes: { 0: 'active' },
    pointers: [ptr(0)],
    hud: { label: '最长有效长度', value: '0' },
    line: [3, 4, 5],
    map: dpEntries(null, 0),
    explain: '定义 <code>dp[i]</code> 为以 i 结尾的最长有效括号长度。下标 0 的字符不可能单独成对，<code>dp[0] = 0</code>。'
  });

  for (let i = 1; i < n; i++) {
    if (s.charAt(i) === '(') {
      push({
        classes: { [i]: 'active' },
        pointers: [ptr(i)],
        hud: { label: 'dp[' + i + ']', value: '0' },
        line: [7],
        map: dpEntries(null, i),
        explain: 'i = ' + i + '：<code>s[' + i + ']</code> 是左括号，不可能成为一个有效子串的结尾，<code>dp[' + i + '] = 0</code>，跳过。'
      });
      continue;
    }

    if (s.charAt(i - 1) === '(') {
      const before = i >= 2 ? dp[i - 2] : 0;
      dp[i] = before + 2;
      const improved = dp[i] > max;
      if (improved) {
        max = dp[i];
        bestStart = i - dp[i] + 1;
        bestEnd = i;
      }

      const link = i >= 2
        ? '，接在 <code>dp[' + (i - 2) + '] = ' + before + '</code> 的有效段之后'
        : '';
      push({
        classes: segmentClasses(i - dp[i] + 1, i),
        pointers: [ptr(i)],
        hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
        line: [8, 9, 10, 19],
        map: dpEntries(i >= 2 ? i - 2 : null, i),
        explain: '<code>s[' + (i - 1) + ']</code> 与 <code>s[' + i + ']</code> 组成 <code>"()"</code>' + link +
          '：<code>dp[' + i + '] = ' + before + ' + 2 = ' + dp[i] + '</code>' + (improved ? '，刷新 max。' : '。')
      });
      continue;
    }

    const prev = dp[i - 1];
    const open = i - prev - 1;

    if (open >= 0 && s.charAt(open) === '(') {
      const before = open >= 1 ? dp[open - 1] : 0;
      dp[i] = prev + 2 + before;
      const improved = dp[i] > max;
      if (improved) {
        max = dp[i];
        bestStart = i - dp[i] + 1;
        bestEnd = i;
      }

      const prefix = open >= 1
        ? '，再拼上左括号前面的 <code>dp[' + (open - 1) + '] = ' + before + '</code>'
        : '';
      const formula = open >= 1 ? prev + ' + 2 + ' + before : prev + ' + 2';
      push({
        classes: segmentClasses(i - dp[i] + 1, i),
        pointers: [ptr(i)],
        hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
        line: [12, 13, 14, 15, 16, 19],
        map: dpEntries(open >= 1 ? open - 1 : null, i),
        explain: '<code>s[' + (i - 1) + ']</code> 是右括号，先借上一段有效后缀 <code>dp[' + (i - 1) + '] = ' + prev +
          '</code>；往前找到与 <code>s[' + i + ']</code> 匹配的左括号在下标 ' + open + prefix +
          '：<code>dp[' + i + '] = ' + formula + ' = ' + dp[i] + '</code>' + (improved ? '，刷新 max。' : '。')
      });
      continue;
    }

    dp[i] = 0;
    push({
      classes: { [i]: 'active' },
      pointers: [ptr(i)],
      hud: { label: 'dp[' + i + ']', value: '0' },
      line: [12, 13, 14],
      map: dpEntries(null, i),
      explain: '以 <code>s[' + i + ']</code> 结尾时，往前找到的位置 open = ' + open +
        ' 并不是左括号，无法配对，<code>dp[' + i + '] = 0</code>。'
    });
  }

  const finalClasses = {};
  if (max > 0) {
    for (let k = bestStart; k <= bestEnd; k++) finalClasses[k] = 'done';
    finalClasses[bestEnd] = 'done new-head';
  }

  push({
    classes: finalClasses,
    pointers: [ptr(null)],
    hud: { label: '答案', value: String(max) },
    line: [21],
    map: dpEntries(null, max > 0 ? bestEnd : null),
    explain: max > 0
      ? '所有下标计算完毕，最长有效子串是下标 ' + bestStart + ' ~ ' + bestEnd + '，长度为 <code>' + max + '</code>。'
      : '所有下标计算完毕，没有任何有效括号子串，返回 <code>0</code>。'
  });

  return states;
}

function makeStackCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildStack(item)
  };
}

function makeDpCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildDp(item)
  };
}

export default {
  id: 32,
  slug: 'longest-valid-parentheses',
  title: '最长有效括号',
  englishTitle: 'Longest Valid Parentheses',
  difficulty: '困难',
  tags: ['字符串', '栈', '动态规划'],
  example: {
    input: 's = "(()"',
    output: '2'
  },
  solutions: [
    {
      id: 'stack',
      num: '01',
      tabLabel: '栈',
      tabSmall: 'O(n) 时间',
      title: '栈记录未匹配下标',
      sub: '哨兵 -1 / 新栈顶就是当前边界',
      file: '方法一 / 栈',
      time: 'O(n)',
      space: 'O(n)',
      idea: '栈中保存未匹配的下标，栈底哨兵表示字符串起点；每遇到右括号弹出栈顶，i 与新栈顶的差值就是以 i 结尾的有效长度。',
      speed: 900,
      legend: [
        { kind: 'chip fresh', label: '刚入栈' },
        { kind: 'chip hit', label: '栈顶边界' }
      ],
      code: CODE_STACK,
      cases: CASES.map(makeStackCase)
    },
    {
      id: 'dp',
      num: '02',
      tabLabel: '动态规划',
      tabSmall: 'dp 数组',
      title: '按结尾下标递推',
      sub: '结尾是 "()" 或 "))" / 拼接前面的有效段',
      file: '方法二 / dp',
      time: 'O(n)',
      space: 'O(n)',
      idea: 'dp[i] 表示以 i 结尾的最长有效括号长度；根据结尾两个字符是 "()" 还是 "))"，分别接上 dp[i-2] 或匹配左括号前面的有效段。',
      speed: 950,
      legend: [
        { kind: 'chip hit', label: '来源 dp' },
        { kind: 'chip fresh', label: '当前 dp[i]' }
      ],
      code: CODE_DP,
      cases: CASES.map(makeDpCase)
    }
  ]
};
