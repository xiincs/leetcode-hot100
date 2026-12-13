const VALUE = { 1: 1, 2: 2, 3: 3, 4: 4 };

const LIST_Y = 44;
const SLOT_X = [38, 62];
const H_X = 12;
const T_X = 88;
const EVICT_X = 50;
const EVICT_Y = 68;

const MANUAL_CODE = [
  'class LRUCache {',
  '    class Node {',
  '        int key, value; Node prev, next;',
  '        Node(int k, int v) { key = k; value = v; }',
  '    }',
  '    private Map<Integer, Node> map = new HashMap<>();',
  '    private int capacity;',
  '    private Node head = new Node(0, 0), tail = new Node(0, 0);',
  '    public LRUCache(int capacity) {',
  '        this.capacity = capacity;',
  '        head.next = tail; tail.prev = head;',
  '    }',
  '    public int get(int key) {',
  '        Node node = map.get(key);',
  '        if (node == null) return -1;',
  '        unlink(node); addFirst(node);',
  '        return node.value;',
  '    }',
  '    public void put(int key, int value) {',
  '        Node node = map.get(key);',
  '        if (node != null) {',
  '            node.value = value; unlink(node); addFirst(node); return;',
  '        }',
  '        if (map.size() == capacity) {',
  '            Node last = tail.prev;',
  '            unlink(last); map.remove(last.key);',
  '        }',
  '        node = new Node(key, value);',
  '        map.put(key, node); addFirst(node);',
  '    }',
  '    private void unlink(Node n) {',
  '        n.prev.next = n.next; n.next.prev = n.prev;',
  '    }',
  '    private void addFirst(Node n) {',
  '        n.prev = head; n.next = head.next;',
  '        head.next.prev = n; head.next = n;',
  '    }',
  '}'
];

const LINKED_CODE = [
  'class LRUCache extends LinkedHashMap<Integer, Integer> {',
  '    private int capacity;',
  '',
  '    public LRUCache(int capacity) {',
  '        super(capacity, 0.75f, true);',
  '        this.capacity = capacity;',
  '    }',
  '',
  '    public int get(int key) {',
  '        return super.getOrDefault(key, -1);',
  '    }',
  '',
  '    public void put(int key, int value) {',
  '        super.put(key, value);',
  '    }',
  '',
  '    @Override',
  '    protected boolean removeEldestEntry(',
  '            Map.Entry<Integer, Integer> eldest) {',
  '        return size() > capacity;',
  '    }',
  '}'
];

const MANUAL_LINES = {
  init: [9, 10, 11],
  putMiss: [19, 20, 24],
  putInsert: [28, 29],
  getFind: [13, 14, 15],
  getMove: [16, 17],
  getMiss: [15],
  putFull: [24, 25],
  evict: [26],
  final: [17]
};

const LINKED_LINES = {
  init: [4, 5, 6],
  putMiss: [13, 14],
  putInsert: [14],
  getFind: [9, 10],
  getMove: [10],
  getMiss: [10],
  putFull: [14, 18, 20],
  evict: [20],
  final: [10]
};

function buildTimeline(mode, lines) {
  const linked = mode === 'linked';
  const states = [];
  const order = [];
  let evicted = null;

  function keyId(key) {
    return 'n' + key;
  }

  function push(opts) {
    const nodes = {
      h: { x: H_X, y: LIST_Y, state: 'idle' },
      t: { x: T_X, y: LIST_Y, state: 'idle' }
    };

    for (let key = 1; key <= 4; key++) {
      const id = keyId(key);
      const slot = order.indexOf(key);
      let x = EVICT_X;
      let y = EVICT_Y;
      let cls = 'is-hidden';

      if (slot !== -1) {
        x = SLOT_X[slot];
        y = LIST_Y;
        cls = 'idle';
        if (opts.activeKey === key) cls = 'active';
        else if (opts.aheadKey === key) cls = 'ahead';
      } else if (evicted === key) {
        cls = 'ghost';
      }

      nodes[id] = { x: x, y: y, state: cls };
    }

    const edges = [];
    const chain = ['h'].concat(order.map(keyId), ['t']);
    for (let i = 0; i < chain.length - 1; i++) {
      edges.push({ from: chain[i], to: chain[i + 1], kind: 'fwd' });
    }

    const entries = order.slice().sort(function (a, b) { return a - b; }).map(function (key) {
      const entry = { key: String(key), value: String(VALUE[key]) };
      if (opts.chips && opts.chips[key]) entry.state = opts.chips[key];
      return entry;
    });

    states.push({
      nodes: nodes,
      edges: edges,
      pointers: opts.pointers || [],
      frames: [],
      map: { title: '哈希表 map：key → value', entries: entries },
      hud: opts.hud,
      line: opts.line,
      explain: opts.explain
    });
  }

  function insertPointer(key) {
    return {
      key: 'new',
      text: 'node = ' + key,
      cls: 'next',
      node: keyId(key)
    };
  }

  function getPointer(key) {
    return {
      key: 'node',
      text: 'node = ' + key,
      cls: 'curr',
      node: keyId(key)
    };
  }

  /* 初始化 */
  push({
    hud: { label: '初始化', value: 'capacity = 2' },
    line: lines.init,
    explain: linked
      ? '新建容量为 2 的缓存：<code>super(capacity, 0.75f, true)</code> 开启访问顺序，最近访问的条目会自动排在链表的最近端；哈希表初始为空。'
      : '新建容量为 2 的缓存：哨兵 <code>head</code> 与 <code>tail</code> 首尾相连，哈希表为空。节点插在 head 后面表示最近使用，tail 前面是最久未使用。'
  });

  /* put(1,1) */
  push({
    hud: { label: 'put(1,1)', value: 'key 1 不存在' },
    line: lines.putMiss,
    explain: '<code>put(1,1)</code> 先查哈希表：key 1 不存在；当前 size = 0，小于 capacity，不需要淘汰，准备创建节点。'
  });
  order.unshift(1);
  push({
    activeKey: 1,
    pointers: [insertPointer(1)],
    chips: { 1: 'fresh' },
    hud: { label: '缓存内容', value: '{1=1}' },
    line: lines.putInsert,
    explain: (linked
      ? '<code>super.put(1,1)</code> 写入哈希表，并把新条目放到访问顺序的最近端。'
      : '创建节点 1，插入到 head 后面（最近使用端），并在哈希表中记录 key 1 到该节点。') +
      ' 链表为 H → 1 → T。'
  });

  /* put(2,2) */
  push({
    hud: { label: 'put(2,2)', value: 'key 2 不存在' },
    line: lines.putMiss,
    explain: '<code>put(2,2)</code>：key 2 不存在；size = 1，小于 capacity，仍有空间，不需要淘汰。'
  });
  order.unshift(2);
  push({
    activeKey: 2,
    pointers: [insertPointer(2)],
    chips: { 2: 'fresh' },
    hud: { label: '缓存内容', value: '{1=1, 2=2}' },
    line: lines.putInsert,
    explain: '把节点 2 插入最近使用端，节点 1 变成最久未使用；链表为 H → 2 → 1 → T，哈希表中有 2 个条目。'
  });

  /* get(1) */
  push({
    activeKey: 1,
    pointers: [getPointer(1)],
    chips: { 1: 'hit' },
    hud: { label: 'get(1)', value: '命中，value = 1' },
    line: lines.getFind,
    explain: '<code>get(1)</code> 在哈希表中命中节点 1，返回 value 1；1 当前位于最久未使用端，需要移到最近使用端。'
  });
  order.splice(order.indexOf(1), 1);
  order.unshift(1);
  push({
    activeKey: 1,
    pointers: [getPointer(1)],
    chips: { 1: 'hit' },
    hud: { label: 'get(1)', value: '返回 1' },
    line: lines.getMove,
    explain: linked
      ? '因为构造时 <code>accessOrder = true</code>，命中过程会自动把条目 1 移到最近使用端；链表变为 H → 1 → 2 → T。'
      : '把节点 1 从原位置摘下，再插到 head 后面；链表变为 H → 1 → 2 → T，节点 2 成为新的 LRU。'
  });

  /* put(3,3) 触发淘汰 */
  push({
    aheadKey: 2,
    pointers: [{
      key: 'lru',
      text: 'tail.prev = 2',
      cls: 'curr',
      node: keyId(2)
    }],
    hud: { label: 'put(3,3)', value: '缓存已满，LRU = 2' },
    line: lines.putFull,
    explain: '<code>put(3,3)</code>：key 3 不存在；size = 2 等于 capacity，缓存已满。链表尾部（tail 前面）的节点 2 是最久未使用的，准备淘汰。'
  });
  order.splice(order.indexOf(2), 1);
  evicted = 2;
  push({
    hud: { label: '逐出', value: 'key 2' },
    line: lines.evict,
    explain: linked
      ? '<code>removeEldestEntry</code> 返回 <code>size() &gt; capacity</code>，LinkedHashMap 自动淘汰最久未使用的条目 2。'
      : '从双向链表中摘下节点 2，并从哈希表 <code>map</code> 中删除 key 2。'
  });
  evicted = null;
  order.unshift(3);
  push({
    activeKey: 3,
    pointers: [insertPointer(3)],
    chips: { 3: 'fresh' },
    hud: { label: '缓存内容', value: '{1=1, 3=3}' },
    line: lines.putInsert,
    explain: '把节点 3 插入最近使用端；链表为 H → 3 → 1 → T，缓存中保留 1 和 3。'
  });

  /* get(2) 未命中 */
  push({
    hud: { label: 'get(2)', value: '未命中，返回 -1' },
    line: lines.getMiss,
    explain: '<code>get(2)</code>：key 2 已在上一轮被逐出，哈希表中不存在，返回 -1。'
  });

  /* put(4,4) 触发淘汰 */
  push({
    aheadKey: 1,
    pointers: [{
      key: 'lru',
      text: 'tail.prev = 1',
      cls: 'curr',
      node: keyId(1)
    }],
    hud: { label: 'put(4,4)', value: '缓存已满，LRU = 1' },
    line: lines.putFull,
    explain: '<code>put(4,4)</code>：key 4 不存在；缓存已满，链表尾部的节点 1 是最久未使用的，准备淘汰。'
  });
  order.splice(order.indexOf(1), 1);
  evicted = 1;
  push({
    hud: { label: '逐出', value: 'key 1' },
    line: lines.evict,
    explain: linked
      ? '<code>removeEldestEntry</code> 再次触发，最久未使用的条目 1 被自动淘汰。'
      : '删除节点 1：从链表中摘下它，并从哈希表中删除 key 1；链表变为 H → 3 → T。'
  });
  evicted = null;
  order.unshift(4);
  push({
    activeKey: 4,
    pointers: [insertPointer(4)],
    chips: { 4: 'fresh' },
    hud: { label: '缓存内容', value: '{3=3, 4=4}' },
    line: lines.putInsert,
    explain: '把节点 4 插入最近使用端；链表为 H → 4 → 3 → T，缓存中保留 3 和 4。'
  });

  /* get(1) 未命中 */
  push({
    hud: { label: 'get(1)', value: '未命中，返回 -1' },
    line: lines.getMiss,
    explain: '<code>get(1)</code>：key 1 已被逐出，返回 -1。'
  });

  /* get(3) 命中并移动 */
  push({
    activeKey: 3,
    pointers: [getPointer(3)],
    chips: { 3: 'hit' },
    hud: { label: 'get(3)', value: '命中，value = 3' },
    line: lines.getFind,
    explain: '<code>get(3)</code> 命中，返回 3；3 位于 LRU 端，需要移到最近使用端。'
  });
  order.splice(order.indexOf(3), 1);
  order.unshift(3);
  push({
    activeKey: 3,
    pointers: [getPointer(3)],
    chips: { 3: 'hit' },
    hud: { label: 'get(3)', value: '返回 3' },
    line: lines.getMove,
    explain: linked
      ? 'accessOrder 为 true，条目 3 被访问后自动移到最近端；链表变为 H → 3 → 4 → T。'
      : '把节点 3 移到 head 后面；链表变为 H → 3 → 4 → T。'
  });

  /* get(4) 命中并移动 */
  push({
    activeKey: 4,
    pointers: [getPointer(4)],
    chips: { 4: 'hit' },
    hud: { label: 'get(4)', value: '命中，value = 4' },
    line: lines.getFind,
    explain: '<code>get(4)</code> 命中，返回 4；4 位于 LRU 端，需要移到最近使用端。'
  });
  order.splice(order.indexOf(4), 1);
  order.unshift(4);
  push({
    activeKey: 4,
    pointers: [getPointer(4)],
    chips: { 4: 'hit' },
    hud: { label: 'get(4)', value: '返回 4' },
    line: lines.getMove,
    explain: linked
      ? 'accessOrder 为 true，条目 4 被访问后自动移到最近端；链表变为 H → 4 → 3 → T。'
      : '把节点 4 移到 head 后面；链表变为 H → 4 → 3 → T。'
  });

  /* 完成 */
  push({
    pointers: [
      { key: 'mru', text: 'MRU = 4', cls: 'head', node: keyId(4) },
      { key: 'lru', text: 'LRU = 3', cls: 'curr', node: keyId(3) }
    ],
    hud: { label: '完成', value: 'MRU = 4，LRU = 3' },
    line: lines.final,
    explain: '所有操作结束：缓存中保留 3 和 4；4 最近被访问，位于最近使用端；3 最久未使用，位于淘汰端。'
  });

  return states;
}

const SCENE = {
  type: 'linked-list',
  nodes: [
    { id: 'h', ghost: true, label: 'H' },
    { id: 't', ghost: true, label: 'T' },
    { id: 'n1', value: 1 },
    { id: 'n2', value: 2 },
    { id: 'n3', value: 3 },
    { id: 'n4', value: 4 }
  ],
  rowLabels: [
    { text: 'H = 最近使用端，T = 最久未使用端', top: 27, cls: 'origin-label' }
  ]
};

export default {
  id: 146,
  slug: 'lru-cache',
  title: 'LRU 缓存',
  englishTitle: 'LRU Cache',
  difficulty: '中等',
  tags: ['设计', '哈希表', '链表', '双向链表'],
  example: {
    input: 'capacity = 2，ops = [put(1,1), put(2,2), get(1), put(3,3), get(2), put(4,4), get(1), get(3), get(4)]',
    output: 'get 返回：1, -1, -1, 3, 4'
  },
  solutions: [
    {
      id: 'hash-doubly-linked',
      num: '01',
      tabLabel: '双向链表 + 哈希表',
      tabSmall: 'O(1)',
      title: '哈希表 + 双向链表',
      sub: '头部最近使用 / 尾部最久未使用',
      file: '方法一 / manual',
      time: 'O(1)',
      space: 'O(capacity)',
      idea: '哈希表记录 key 到节点的映射；双向链表按访问顺序排列，节点被访问时移到头部，容量满时删除尾部节点。',
      speed: 980,
      legend: [{ kind: 'fwd', label: 'next 指针' }],
      scene: SCENE,
      code: MANUAL_CODE,
      states: buildTimeline('manual', MANUAL_LINES)
    },
    {
      id: 'linked-hash-map',
      num: '02',
      tabLabel: 'LinkedHashMap',
      tabSmall: '内置实现',
      title: 'LinkedHashMap 访问顺序',
      sub: 'accessOrder = true / 自动淘汰最久未用',
      file: '方法二 / LinkedHashMap',
      time: 'O(1)',
      space: 'O(capacity)',
      idea: '构造 LinkedHashMap 时开启 accessOrder，访问过的条目会自动移到最近端；重写 removeEldestEntry，在容量超出时淘汰最久未使用的条目。',
      speed: 900,
      legend: [{ kind: 'fwd', label: '访问顺序' }],
      scene: SCENE,
      code: LINKED_CODE,
      states: buildTimeline('linked', LINKED_LINES)
    }
  ]
};
