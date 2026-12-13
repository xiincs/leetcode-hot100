const CASES = [
  {
    label: '示例 1',
    s: 'leetcode',
    wordDict: ['leet', 'code'],
    output: 'true'
  },
  {
    label: '示例 2',
    s: 'applepenapple',
    wordDict: ['apple', 'pen'],
    output: 'true'
  },
  {
    label: '示例 3',
    s: 'catsandog',
    wordDict: ['cats', 'dog', 'sand', 'and', 'cat'],
    output: 'false'
  },
  {
    label: '需要绕路',
    s: 'cars',
    wordDict: ['car', 'ca', 'rs'],
    output: 'true'
  }
];

const CODE_DP = [
  'class Solution {',
  '    public boolean wordBreak(String s, List<String> wordDict) {',
  '        boolean[] dp = new boolean[s.length() + 1];',
  '        dp[0] = true;',
  '        for (int i = 1; i <= s.length(); i++) {',
  '            for (String word : wordDict) {',
  '                int len = word.length();',
  '                if (i >= len && dp[i - len] && s.startsWith(word, i - len)) {',
  '                    dp[i] = true;',
  '                    break;',
  '                }',
  '            }',
  '        }',
  '        return dp[s.length()];',
  '    }',
  '}'
];

const CODE_MEMO = [
  'class Solution {',
  '    private Boolean[] memo;',
  '',
  '    public boolean wordBreak(String s, List<String> wordDict) {',
  '        memo = new Boolean[s.length() + 1];',
  '        return dfs(s, wordDict, 0);',
  '    }',
  '',
  '    private boolean dfs(String s, List<String> wordDict, int start) {',
  '        if (start == s.length()) {',
  '            return true;',
  '        }',
  '        if (memo[start] != null) {',
  '            return memo[start];',
  '        }',
  '        for (String word : wordDict) {',
  '            int end = start + word.length();',
  '            if (end <= s.length() && s.startsWith(word, start) && dfs(s, wordDict, end)) {',
  '                memo[start] = true;',
  '                return true;',
  '            }',
  '        }',
  '        memo[start] = false;',
  '        return false;',
  '    }',
  '}'
];

function inputText(item) {
  return 's = "' + item.s + '", wordDict = ["' + item.wordDict.join('","') + '"]';
}

function xsFor(count) {
  if (count <= 1) return [50];
  const step = Math.min(9.5, 60 / (count - 1));
  const spread = step * (count - 1);
  const start = 50 - spread / 2;
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(start + step * i);
  return xs;
}

function makeScene(item) {
  const scene = {
    type: 'array',
    nodes: item.s.split('').map(function (ch, index) {
      return { id: 'c' + index, value: ch, index: index, cell: true };
    }),
    rowLabels: []
  };
  if (item.s.length >= 12) {
    scene.nodeSize = 'clamp(30px, 2.8vw, 38px)';
  }
  return scene;
}

/* ───────────────── 方法一：按结束位置动态规划 ───────────────── */

function buildDp(item) {
  const s = item.s;
  const dict = item.wordDict;
  const n = s.length;
  const xs = xsFor(n);
  const Y = 46;
  const dp = new Array(n + 1).fill(false);
  const choice = new Array(n + 1).fill(null);
  const states = [];

  dp[0] = true;

  function makeNodes(start, end, matched) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      let cls = 'idle';
      if (start != null && k >= start && k < end) {
        cls = matched ? 'new-head' : 'active';
      }
      if (k === end - 1 && end - 1 >= 0 && end - 1 < n) {
        cls = matched ? 'done new-head' : 'active';
      }
      nodes['c' + k] = { x: xs[k], y: Y, state: cls };
    }
    return nodes;
  }

  function ptrI(i) {
    return { key: 'i', text: 'i = ' + i, cls: 'curr', node: 'c' + (i - 1) };
  }

  function ptrStart(start) {
    return { key: 'start', text: 'start = ' + start, cls: 'left', node: 'c' + start };
  }

  function makeFrames(activeWord) {
    return dict.map(function (word, index) {
      return {
        key: 'w' + index,
        name: '"' + word + '"',
        sub: 'len ' + word.length,
        status: word === activeWord ? 'active' : 'waiting'
      };
    });
  }

  function makeMap(hitIndex, freshIndex) {
    const entries = [];
    for (let k = 0; k <= n; k++) {
      const entry = { key: 'dp[' + k + ']', value: String(dp[k]) };
      if (hitIndex === k) entry.state = 'hit';
      else if (freshIndex === k) entry.state = 'fresh';
      entries.push(entry);
    }
    return { title: 'dp 数组（前缀 → 能否拆分）', entries: entries };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts.start, opts.end, opts.matched),
      edges: [],
      pointers: opts.pointers,
      frames: makeFrames(opts.word),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: makeMap(opts.hit, opts.fresh)
    });
  }

  push({
    start: null,
    end: 0,
    matched: false,
    pointers: [],
    word: null,
    hud: { label: 'dp[0]', value: 'true' },
    line: [3, 4],
    hit: null,
    fresh: 0,
    explain: '初始化布尔数组 <code>dp</code>，<code>dp[0] = true</code> 表示空前缀可以拆分；' +
      '其余位置默认 false。下面从左到右计算每个前缀是否可拆分。'
  });

  for (let i = 1; i <= n; i++) {
    let matched = false;

    for (let wi = 0; wi < dict.length; wi++) {
      const word = dict[wi];
      const len = word.length;
      const fits = i >= len;
      const start = i - len;
      const prefixOk = fits && dp[start];
      const wordOk = prefixOk && s.startsWith(word, start);

      const pointers = [ptrI(i)];
      if (fits) pointers.push(ptrStart(start));

      if (wordOk) {
        dp[i] = true;
        choice[i] = word;
        matched = true;

        push({
          start: start,
          end: i,
          matched: true,
          pointers: pointers,
          word: word,
          hud: { label: 'dp[' + i + ']', value: 'true' },
          line: [8, 9, 10],
          hit: start,
          fresh: i,
          explain: 'i = ' + i + '，尝试 <code>"' + word + '"</code>：' +
            '<code>dp[' + start + '] = true</code> 且 s[' + start + '..' + i + ') = "' +
            s.slice(start, i) + '" 正好等于该单词，所以 <code>dp[' + i + '] = true</code>，break。'
        });
        break;
      }

      let why;
      if (!fits) {
        why = '单词长度 ' + len + ' 大于当前前缀长度 ' + i;
      } else if (!dp[start]) {
        why = '前缀 <code>dp[' + start + '] = false</code>';
      } else {
        why = 's[' + start + '..' + i + ') = "' + s.slice(start, i) +
          '" 不等于 "' + word + '"';
      }

      push({
        start: fits ? start : null,
        end: i,
        matched: false,
        pointers: pointers,
        word: word,
        hud: { label: 'dp[' + i + ']', value: String(dp[i]) },
        line: [6, 7, 8],
        hit: fits ? start : null,
        fresh: i,
        explain: 'i = ' + i + '，尝试 <code>"' + word + '"</code>：' + why + '，跳过。'
      });
    }

    if (!matched) {
      push({
        start: null,
        end: i,
        matched: false,
        pointers: [ptrI(i)],
        word: null,
        hud: { label: 'dp[' + i + ']', value: 'false' },
        line: [6],
        hit: null,
        fresh: i,
        explain: '所有单词都尝试完毕，没有任何一个能接在可拆分的前缀后面，' +
          '<code>dp[' + i + '] = false</code>。'
      });
    }
  }

  let parts = [];
  if (dp[n]) {
    let idx = n;
    while (idx > 0 && choice[idx]) {
      parts.unshift(choice[idx]);
      idx -= choice[idx].length;
    }
  }

  const finalNodes = {};
  for (let k = 0; k < n; k++) {
    const cls = dp[n] ? (k === n - 1 ? 'done new-head' : 'done') : 'idle';
    finalNodes['c' + k] = { x: xs[k], y: Y, state: cls };
  }

  states.push({
    nodes: finalNodes,
    edges: [],
    pointers: [],
    frames: [],
    hud: { label: '答案', value: dp[n] ? 'true' : 'false' },
    line: [14],
    explain: dp[n]
      ? '<code>dp[' + n + '] = true</code>，存在拆分方案：' +
        parts.map(function (word) { return '"' + word + '"'; }).join(' + ') + '。'
      : '<code>dp[' + n + '] = false</code>，不存在使用字典单词拼出整个字符串的方案，返回 false。',
    map: makeMap(null, n)
  });

  return states;
}

/* ───────────────── 方法二：记忆化 DFS ───────────────── */

function buildMemo(item) {
  const s = item.s;
  const dict = item.wordDict;
  const n = s.length;
  const xs = xsFor(n);
  const Y = 46;
  const memo = new Array(n + 1).fill(null);
  const choice = new Array(n + 1).fill(null);
  const states = [];
  const stack = [];
  let callSeq = 0;

  function makeNodes(opts) {
    const nodes = {};
    for (let k = 0; k < n; k++) {
      let cls = 'idle';
      if (opts.doneAll) {
        cls = k === n - 1 ? 'done new-head' : 'done';
      } else {
        if (opts.sliceStart != null && k >= opts.sliceStart && k < opts.sliceEnd) {
          cls = opts.matched ? 'new-head' : 'active';
        }
        if (opts.focus === k &&
            !(opts.sliceStart != null && k >= opts.sliceStart && k < opts.sliceEnd)) {
          cls = 'active';
        }
      }
      nodes['c' + k] = { x: xs[k], y: Y, state: cls };
    }
    return nodes;
  }

  function ptrStart(start) {
    if (start >= n) {
      return {
        key: 'start',
        text: 'start = ' + start,
        cls: 'curr',
        node: null,
        unboundX: 93,
        yRef: 'c' + (n - 1)
      };
    }
    return { key: 'start', text: 'start = ' + start, cls: 'curr', node: 'c' + start };
  }

  function ptrEnd(end) {
    if (end <= 0 || end > n) return null;
    return { key: 'end', text: 'end = ' + end, cls: 'next', node: 'c' + (end - 1) };
  }

  function makeFrames() {
    return stack.map(function (frame) {
      return {
        key: frame.key,
        name: 'dfs(' + frame.start + ')',
        sub: frame.sub || '',
        status: frame.status
      };
    });
  }

  function makeMap(hitIndex, freshIndex) {
    const entries = [];
    for (let k = 0; k <= n; k++) {
      const entry = {
        key: 'memo[' + k + ']',
        value: memo[k] == null ? '?' : String(memo[k])
      };
      if (hitIndex === k) entry.state = 'hit';
      else if (freshIndex === k) entry.state = 'fresh';
      entries.push(entry);
    }
    return { title: 'memo（起点 → 后缀能否拆分）', entries: entries };
  }

  function push(opts) {
    states.push({
      nodes: makeNodes(opts),
      edges: [],
      pointers: opts.pointers || [],
      frames: makeFrames(),
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain,
      map: makeMap(opts.hit, opts.fresh)
    });
  }

  function dfs(start) {
    const frame = { key: 'f' + (callSeq++), start: start, status: 'active', sub: '进入' };
    if (stack.length) stack[stack.length - 1].status = 'waiting';
    stack.push(frame);

    push({
      focus: start < n ? start : null,
      pointers: [ptrStart(start)],
      hud: { label: 'start', value: String(start) },
      line: [10],
      hit: start,
      fresh: null,
      explain: '调用 <code>dfs(' + start + ')</code>，判断从下标 ' + start +
        ' 开始的后缀能否由字典单词拼出。'
    });

    if (start === n) {
      frame.status = 'returned';
      frame.sub = '返回 true';
      push({
        focus: null,
        pointers: [ptrStart(start)],
        hud: { label: 'start', value: String(start) },
        line: [10, 11],
        hit: null,
        fresh: null,
        explain: '<code>start == s.length()</code>，后缀为空，说明前面的单词刚好拼完，返回 true。'
      });
      stack.pop();
      return true;
    }

    if (memo[start] != null) {
      frame.status = 'returned';
      frame.sub = '返回 ' + memo[start];
      push({
        focus: start,
        pointers: [ptrStart(start)],
        hud: { label: 'memo[' + start + ']', value: String(memo[start]) },
        line: [13, 14],
        hit: start,
        fresh: null,
        explain: '<code>memo[' + start + ']</code> 已经有值 ' + memo[start] +
          '，直接复用结果，不再重复搜索。'
      });
      stack.pop();
      return memo[start];
    }

    for (let wi = 0; wi < dict.length; wi++) {
      const word = dict[wi];
      const end = start + word.length;
      const fits = end <= n;
      const wordOk = fits && s.startsWith(word, start);

      const pointers = [ptrStart(start)];
      const endPointer = fits ? ptrEnd(end) : null;
      if (endPointer) pointers.push(endPointer);

      push({
        focus: start,
        sliceStart: start,
        sliceEnd: Math.min(end, n),
        matched: false,
        pointers: pointers,
        hud: { label: '尝试', value: '"' + word + '" @ ' + start },
        line: [16, 17, 18],
        hit: start,
        fresh: fits ? end : null,
        explain: '尝试单词 <code>"' + word + '"</code>：end = ' + start + ' + ' +
          word.length + ' = ' + end +
          (fits
            ? '，s[' + start + '..' + end + ') = "' + s.slice(start, end) + '"'
            : '，超出字符串末尾') +
          (fits && !wordOk ? '，与单词不匹配' : '') + '。'
      });

      if (!fits) {
        frame.sub = '"' + word + '" 太长';
        continue;
      }
      if (!wordOk) {
        frame.sub = '"' + word + '" 不匹配';
        continue;
      }

      frame.sub = '进入 dfs(' + end + ')';
      const ok = dfs(end);
      frame.status = 'active';

      if (ok) {
        memo[start] = true;
        choice[start] = word;
        frame.status = 'returned';
        frame.sub = '返回 true';

        push({
          focus: null,
          sliceStart: start,
          sliceEnd: end,
          matched: true,
          pointers: [ptrStart(start), ptrEnd(end)],
          hud: { label: 'memo[' + start + ']', value: 'true' },
          line: [19, 20],
          hit: null,
          fresh: start,
          explain: '<code>dfs(' + end + ')</code> 返回 true，说明单词 "' + word +
            '" 后面的部分也能拆分，于是 <code>memo[' + start + '] = true</code>，返回 true。'
        });
        stack.pop();
        return true;
      }

      frame.sub = 'dfs(' + end + ') = false';
    }

    memo[start] = false;
    frame.status = 'returned';
    frame.sub = '返回 false';

    push({
      focus: start,
      pointers: [ptrStart(start)],
      hud: { label: 'memo[' + start + ']', value: 'false' },
      line: [23, 24],
      hit: null,
      fresh: start,
      explain: '所有单词都无法让从 ' + start + ' 开始的后缀继续拆分，' +
        '<code>memo[' + start + '] = false</code>，返回 false。'
    });
    stack.pop();
    return false;
  }

  const result = dfs(0);

  let parts = [];
  if (result) {
    let idx = 0;
    while (idx < n && choice[idx]) {
      parts.push(choice[idx]);
      idx += choice[idx].length;
    }
  }

  const finalNodes = {};
  for (let k = 0; k < n; k++) {
    finalNodes['c' + k] = {
      x: xs[k],
      y: Y,
      state: result ? (k === n - 1 ? 'done new-head' : 'done') : 'idle'
    };
  }

  states.push({
    nodes: finalNodes,
    edges: [],
    pointers: [],
    frames: [],
    hud: { label: '答案', value: result ? 'true' : 'false' },
    line: [6],
    explain: result
      ? '<code>memo[0] = true</code>，存在拆分方案：' +
        parts.map(function (word) { return '"' + word + '"'; }).join(' + ') + '。'
      : '<code>memo[0] = false</code>，不存在使用字典单词拼出整个字符串的方案，返回 false。',
    map: makeMap(null, null)
  });

  return states;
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

function makeMemoCase(item) {
  return {
    label: item.label,
    input: inputText(item),
    output: item.output,
    scene: makeScene(item),
    states: buildMemo(item)
  };
}

export default {
  id: 139,
  slug: 'word-break',
  title: '单词拆分',
  englishTitle: 'Word Break',
  difficulty: '中等',
  tags: ['动态规划', '字符串', '记忆化搜索', '哈希表'],
  example: {
    input: 's = "leetcode", wordDict = ["leet","code"]',
    output: 'true'
  },
  solutions: [
    {
      id: 'dp',
      num: '01',
      tabLabel: '动态规划',
      tabSmall: '按结束位置',
      title: '按结束位置递推',
      sub: 'dp[i] 表示前缀能否拆分',
      file: '方法一 / DP',
      time: 'O(n × m × L)',
      space: 'O(n)',
      idea: 'dp[i] 表示 s 的前 i 个字符能否被拆分。对每个结束位置 i 枚举字典单词：若 i 足够长、dp[i - len] 为 true，且 s[i - len, i) 正好等于该单词，则 dp[i] = true。',
      speed: 820,
      legend: [
        { kind: 'chip fresh', label: '当前尝试窗口' },
        { kind: 'chip match', label: '匹配成功的单词' },
        { kind: 'chip hit', label: '参照的 dp[start]' },
        { kind: 'chip done', label: '最终可拆分' }
      ],
      code: CODE_DP,
      cases: CASES.map(makeDpCase)
    },
    {
      id: 'memo-dfs',
      num: '02',
      tabLabel: '记忆化 DFS',
      tabSmall: '从起点向后',
      title: '记忆化 DFS 搜索后缀',
      sub: 'memo 复用结果 / 回溯尝试单词',
      file: '方法二 / memo',
      time: 'O(n × m × L)',
      space: 'O(n)',
      idea: 'dfs(start) 表示从 start 开始的后缀能否拆分。依次尝试字典单词：若匹配且 dfs(end) 也返回 true，则当前后缀可拆分。memo[start] 缓存结果，避免重复搜索同一个起点。',
      speed: 860,
      legend: [
        { kind: 'chip fresh', label: '当前尝试窗口' },
        { kind: 'chip match', label: '成功路径' },
        { kind: 'chip done', label: '最终可拆分' }
      ],
      code: CODE_MEMO,
      cases: CASES.map(makeMemoCase)
    }
  ]
};
