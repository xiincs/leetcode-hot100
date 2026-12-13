const Y = 42;

const MAP_TITLE_SORT = '分组表 map：排序 key → 单词列表';
const MAP_TITLE_COUNT = '分组表 map：计数 key → 单词列表';

const CASES = [
  {
    label: '示例 1',
    strs: ['eat', 'tea', 'tan', 'ate', 'nat', 'bat'],
    output: '[["bat"],["nat","tan"],["ate","eat","tea"]]'
  },
  {
    label: '示例 2',
    strs: [''],
    output: '[[""]]'
  },
  {
    label: '示例 3',
    strs: ['a'],
    output: '[["a"]]'
  }
];

const SORT_CODE = [
  'class Solution {',
  '    public List<List<String>> groupAnagrams(String[] strs) {',
  '        Map<String, List<String>> map = new HashMap<>();',
  '        for (String s : strs) {',
  '            char[] chars = s.toCharArray();',
  '            Arrays.sort(chars);',
  '            String key = new String(chars);',
  '            if (!map.containsKey(key)) {',
  '                map.put(key, new ArrayList<>());',
  '            }',
  '            map.get(key).add(s);',
  '        }',
  '        return new ArrayList<>(map.values());',
  '    }',
  '}'
];

const COUNT_CODE = [
  'class Solution {',
  '    public List<List<String>> groupAnagrams(String[] strs) {',
  '        Map<String, List<String>> map = new HashMap<>();',
  '        for (String s : strs) {',
  '            int[] count = new int[26];',
  '            for (char c : s.toCharArray()) {',
  '                count[c - \'a\']++;',
  '            }',
  '            StringBuilder sb = new StringBuilder();',
  '            for (int k = 0; k < 26; k++) {',
  '                sb.append(count[k]).append(\'#\');',
  '            }',
  '            String key = sb.toString();',
  '            if (!map.containsKey(key)) {',
  '                map.put(key, new ArrayList<>());',
  '            }',
  '            map.get(key).add(s);',
  '        }',
  '        return new ArrayList<>(map.values());',
  '    }',
  '}'
];

function displayWord(value) {
  return value === '' ? '""' : value;
}

function xsFor(count) {
  if (count <= 1) return [50];
  const step = Math.min(14, 64 / (count - 1));
  const spread = step * (count - 1);
  const start = 50 - spread / 2;
  const xs = [];
  for (let i = 0; i < count; i++) xs.push(start + step * i);
  return xs;
}

function makeScene(item) {
  return {
    type: 'array',
    nodes: item.strs.map(function (value, index) {
      return {
        id: 'n' + index,
        value: value,
        label: displayWord(value),
        index: index,
        cell: true
      };
    })
  };
}

function sortedKey(value) {
  return value.split('').sort().join('');
}

function charCounts(value) {
  const counts = new Array(26).fill(0);
  for (let i = 0; i < value.length; i++) {
    counts[value.charCodeAt(i) - 97] += 1;
  }
  return counts;
}

function compactCountKey(counts) {
  let out = '';
  for (let k = 0; k < 26; k++) {
    if (counts[k] > 0) out += String.fromCharCode(97 + k) + counts[k];
  }
  return out || '全0';
}

function countSummary(counts) {
  const parts = [];
  for (let k = 0; k < 26; k++) {
    if (counts[k] > 0) parts.push(String.fromCharCode(97 + k) + ':' + counts[k]);
  }
  return parts.length ? parts.join(' ') : '全 0';
}

function countDetail(counts) {
  const parts = [];
  for (let k = 0; k < 26; k++) {
    if (counts[k] > 0) {
      parts.push(String.fromCharCode(97 + k) + ' 出现 ' + counts[k] + ' 次');
    }
  }
  return parts.join('，');
}

function groupListText(words) {
  return words.map(displayWord).join(', ');
}

function mapEntries(groups, highlightKey, highlightState) {
  const entries = [];
  groups.forEach(function (words, key) {
    const entry = {
      key: displayWord(key),
      value: words.length ? groupListText(words) : '（空）'
    };
    if (highlightKey != null && key === highlightKey) {
      entry.state = highlightState || 'hit';
    }
    entries.push(entry);
  });
  return entries;
}

function makeNodes(xs, count, active, processed, final) {
  const nodes = {};
  for (let k = 0; k < count; k++) {
    let state = 'idle';
    if (k < processed) state = 'done';
    if (k === active) state = (k < processed) ? 'done active' : 'active';
    if (final) state = 'done new-head';
    nodes['n' + k] = { x: xs[k], y: Y, state: state };
  }
  return nodes;
}

function pointerI(index) {
  return { key: 'i', text: 'i = ' + index, cls: 'curr', node: 'n' + index };
}

function pointerKey(index, keyText) {
  return { key: 'key', text: 'key = ' + keyText, cls: 'next', node: 'n' + index };
}

function pushState(states, opts) {
  states.push({
    nodes: opts.nodes,
    edges: [],
    pointers: opts.pointers || [],
    frames: [],
    hud: opts.hud,
    line: opts.line,
    explain: opts.explain,
    map: opts.map
  });
}

/* ───────────────── 方法一：排序后的字符串作为 key ───────────────── */

function buildSort(item) {
  const strs = item.strs;
  const n = strs.length;
  const xs = xsFor(n);
  const groups = new Map();
  const states = [];

  pushState(states, {
    nodes: makeNodes(xs, n, null, 0, false),
    pointers: [],
    map: { title: MAP_TITLE_SORT, entries: [] },
    hud: { label: '分组数', value: '0' },
    line: [3],
    explain: '初始化空哈希表 <code>map</code>。异位词按字符排序后完全相同，所以“排序后的字符串”可以作为分组 key。'
  });

  for (let i = 0; i < n; i++) {
    const s = strs[i];
    const word = displayWord(s);
    const key = sortedKey(s);
    const keyText = displayWord(key);
    const pos = '第 ' + (i + 1) + ' 个';

    pushState(states, {
      nodes: makeNodes(xs, n, i, i, false),
      pointers: [pointerI(i)],
      map: { title: MAP_TITLE_SORT, entries: mapEntries(groups) },
      hud: { label: '当前单词', value: word },
      line: [4],
      explain: '取出' + pos + '单词 <code>' + word + '</code>，准备把它转成字符数组。'
    });

    let sortExplain;
    if (s.length === 0) {
      sortExplain = '空串没有任何字符，排序后仍是空串，得到 <code>key = ""</code>。';
    } else if (s.length === 1) {
      sortExplain = '单词 <code>' + word + '</code> 只有 1 个字符，排序后不变，得到 <code>key = "' + key + '"</code>。';
    } else {
      const before = s.split('').join('、');
      const after = key.split('').join('、');
      sortExplain = '把 <code>' + word + '</code> 拆成字符并升序排序：' + before + ' → ' + after +
        '，得到 <code>key = "' + key + '"</code>。';
    }

    pushState(states, {
      nodes: makeNodes(xs, n, i, i, false),
      pointers: [pointerI(i), pointerKey(i, keyText)],
      map: { title: MAP_TITLE_SORT, entries: mapEntries(groups) },
      hud: { label: '排序 key', value: keyText },
      line: [5, 6, 7],
      explain: sortExplain
    });

    const hit = groups.has(key);
    const existing = hit ? groups.get(key) : null;

    pushState(states, {
      nodes: makeNodes(xs, n, i, i, false),
      pointers: [pointerI(i), pointerKey(i, keyText)],
      map: {
        title: MAP_TITLE_SORT,
        entries: hit ? mapEntries(groups, key, 'hit') : mapEntries(groups)
      },
      hud: { label: '查表结果', value: hit ? '命中' : '未命中' },
      line: [8],
      explain: hit
        ? '查表命中：<code>map.containsKey("' + key + '")</code> 为 true，前面加入的 <code>' +
          groupListText(existing) + '</code> 与当前 <code>' + word + '</code> 互为异位词，直接复用这个分组。'
        : '查表未命中：<code>map.containsKey("' + key + '")</code> 为 false，这个 key 第一次出现，需要新建分组。'
    });

    if (!hit) {
      groups.set(key, []);
      pushState(states, {
        nodes: makeNodes(xs, n, i, i, false),
        pointers: [pointerI(i), pointerKey(i, keyText)],
        map: { title: MAP_TITLE_SORT, entries: mapEntries(groups, key, 'fresh') },
        hud: { label: '新建分组', value: keyText },
        line: [9, 10],
        explain: '执行 <code>map.put("' + key + '", new ArrayList<>())</code>，为这个 key 建一个空分组。'
      });
    }

    const words = groups.get(key);
    words.push(s);

    pushState(states, {
      nodes: makeNodes(xs, n, i, i + 1, false),
      pointers: [pointerI(i), pointerKey(i, keyText)],
      map: { title: MAP_TITLE_SORT, entries: mapEntries(groups, key, hit ? 'hit' : 'fresh') },
      hud: { label: '该组单词数', value: String(words.length) },
      line: [11],
      explain: '执行 <code>map.get("' + key + '").add(' + word + ')</code>，把 <code>' + word +
        '</code> 放入该分组，现在组内是 <code>[' + groupListText(words) + ']</code>。'
    });
  }

  pushState(states, {
    nodes: makeNodes(xs, n, null, n, true),
    pointers: [],
    map: { title: MAP_TITLE_SORT, entries: mapEntries(groups) },
    hud: { label: '分组数', value: String(groups.size) },
    line: [13],
    explain: '遍历结束，所有单词都进入了对应分组。返回 <code>new ArrayList<>(map.values())</code>，共 ' +
      groups.size + ' 组。'
  });

  return states;
}

/* ───────────────── 方法二：26 个字母的计数作为 key ───────────────── */

function buildCount(item) {
  const strs = item.strs;
  const n = strs.length;
  const xs = xsFor(n);
  const groups = new Map();
  const states = [];

  pushState(states, {
    nodes: makeNodes(xs, n, null, 0, false),
    pointers: [],
    map: { title: MAP_TITLE_COUNT, entries: [] },
    hud: { label: '分组数', value: '0' },
    line: [3],
    explain: '初始化空哈希表 <code>map</code>。异位词每个字母的出现次数完全相同，所以“26 个字母的计数序列”可以作为分组 key。'
  });

  for (let i = 0; i < n; i++) {
    const s = strs[i];
    const word = displayWord(s);
    const counts = charCounts(s);
    const key = compactCountKey(counts);
    const summary = countSummary(counts);
    const pos = '第 ' + (i + 1) + ' 个';

    pushState(states, {
      nodes: makeNodes(xs, n, i, i, false),
      pointers: [pointerI(i)],
      map: { title: MAP_TITLE_COUNT, entries: mapEntries(groups) },
      hud: { label: '当前单词', value: word },
      line: [4],
      explain: '取出' + pos + '单词 <code>' + word + '</code>，准备统计它的字母出现次数。'
    });

    pushState(states, {
      nodes: makeNodes(xs, n, i, i, false),
      pointers: [pointerI(i)],
      map: { title: MAP_TITLE_COUNT, entries: mapEntries(groups) },
      hud: { label: '非零计数', value: summary },
      line: [5, 6, 7],
      explain: s === ''
        ? '空串没有任何字符，26 个计数全部保持 0。'
        : '遍历 <code>' + word + '</code> 的每个字符，执行 <code>count[c - \'a\']++</code>：' +
          countDetail(counts) + '，其余字母为 0。'
    });

    pushState(states, {
      nodes: makeNodes(xs, n, i, i, false),
      pointers: [pointerI(i), pointerKey(i, key)],
      map: { title: MAP_TITLE_COUNT, entries: mapEntries(groups) },
      hud: { label: '计数 key', value: key },
      line: [9, 10, 11, 12, 13],
      explain: s === ''
        ? '把 26 个计数依次拼接，得到的 key 是一串 0；面板为了简洁记为 <code>全0</code>。'
        : '把 <code>count[0..25]</code> 依次拼接成 key：面板只展示非零项，简写为 <code>' + key +
          '</code>；代码里是完整的 26 段计数。'
    });

    const hit = groups.has(key);
    const existing = hit ? groups.get(key) : null;

    pushState(states, {
      nodes: makeNodes(xs, n, i, i, false),
      pointers: [pointerI(i), pointerKey(i, key)],
      map: {
        title: MAP_TITLE_COUNT,
        entries: hit ? mapEntries(groups, key, 'hit') : mapEntries(groups)
      },
      hud: { label: '查表结果', value: hit ? '命中' : '未命中' },
      line: [14],
      explain: hit
        ? '查表命中：map 中已有相同的计数 key，前面加入的 <code>' + groupListText(existing) +
          '</code> 与当前 <code>' + word + '</code> 的计数完全相同，直接复用这个分组。'
        : '查表未命中：map 中还没有相同的计数 key，这个模式第一次出现，需要新建分组。'
    });

    if (!hit) {
      groups.set(key, []);
      pushState(states, {
        nodes: makeNodes(xs, n, i, i, false),
        pointers: [pointerI(i), pointerKey(i, key)],
        map: { title: MAP_TITLE_COUNT, entries: mapEntries(groups, key, 'fresh') },
        hud: { label: '新建分组', value: key },
        line: [15, 16],
        explain: '执行 <code>map.put(key, new ArrayList<>())</code>，为这串计数建一个空分组。'
      });
    }

    const words = groups.get(key);
    words.push(s);

    pushState(states, {
      nodes: makeNodes(xs, n, i, i + 1, false),
      pointers: [pointerI(i), pointerKey(i, key)],
      map: { title: MAP_TITLE_COUNT, entries: mapEntries(groups, key, hit ? 'hit' : 'fresh') },
      hud: { label: '该组单词数', value: String(words.length) },
      line: [17],
      explain: '执行 <code>map.get(key).add(' + word + ')</code>，把 <code>' + word +
        '</code> 放入该分组，现在组内是 <code>[' + groupListText(words) + ']</code>。'
    });
  }

  pushState(states, {
    nodes: makeNodes(xs, n, null, n, true),
    pointers: [],
    map: { title: MAP_TITLE_COUNT, entries: mapEntries(groups) },
    hud: { label: '分组数', value: String(groups.size) },
    line: [19],
    explain: '遍历结束，所有单词都进入了对应分组。返回 <code>new ArrayList<>(map.values())</code>，共 ' +
      groups.size + ' 组。'
  });

  return states;
}

function makeCase(item, build) {
  return {
    label: item.label,
    input: 'strs = [' + item.strs.map(function (value) {
      return '"' + value + '"';
    }).join(',') + ']',
    output: item.output,
    scene: makeScene(item),
    states: build(item)
  };
}

export default {
  id: 49,
  slug: 'group-anagrams',
  title: '字母异位词分组',
  englishTitle: 'Group Anagrams',
  difficulty: '中等',
  tags: ['数组', '哈希表', '字符串', '排序'],
  example: {
    input: 'strs = ["eat","tea","tan","ate","nat","bat"]',
    output: '[["bat"],["nat","tan"],["ate","eat","tea"]]'
  },
  solutions: [
    {
      id: 'sort-key',
      num: '01',
      tabLabel: '排序哈希',
      tabSmall: 'O(n·k log k)',
      title: '排序后的字符串作为 key',
      sub: '字符排序 / 异位词得到同一个 key',
      file: '方法一 / 排序 + 哈希表',
      time: 'O(n × k log k)',
      space: 'O(n × k)',
      idea: '把每个单词的字符升序排序得到规范 key，异位词排序后必然相同；用哈希表把相同 key 的单词归入同一列表。',
      speed: 900,
      legend: [
        { kind: 'chip done', label: '已分组单词' },
        { kind: 'chip fresh', label: '新建分组' },
        { kind: 'chip hit', label: '命中分组' }
      ],
      code: SORT_CODE,
      cases: CASES.map(function (item) { return makeCase(item, buildSort); })
    },
    {
      id: 'count-key',
      num: '02',
      tabLabel: '计数哈希',
      tabSmall: 'O(n × k)',
      title: '26 个字母的计数作为 key',
      sub: '统计每个字母 / 异位词计数相同',
      file: '方法二 / 计数 + 哈希表',
      time: 'O(n × k)',
      space: 'O(n × k)',
      idea: '统计每个单词中 a~z 的出现次数，用计数序列作为 key；异位词的计数序列完全相同，同 key 归入同一组。动画面板把计数 key 简写为非零项，例如 a1e1t1。',
      speed: 920,
      legend: [
        { kind: 'chip done', label: '已统计单词' },
        { kind: 'chip fresh', label: '新分组 key' },
        { kind: 'chip hit', label: '命中分组 key' }
      ],
      code: COUNT_CODE,
      cases: CASES.map(function (item) { return makeCase(item, buildCount); })
    }
  ]
};
