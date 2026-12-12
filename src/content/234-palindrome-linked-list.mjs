const XS = [15, 29, 43, 57, 71, 85];
const Y = 56;
const NULL_X = 93;

const XS_ARRAY = [15, 29, 43, 57, 71, 85];
const Y_LIST = 36;
const Y_ARRAY = 72;

const CODE_REVERSE_HALF = [
  'class Solution {',
  '    public boolean isPalindrome(ListNode head) {',
  '        ListNode slow = head, fast = head;',
  '        while (fast != null && fast.next != null) {',
  '            slow = slow.next;',
  '            fast = fast.next.next;',
  '        }',
  '        ListNode prev = null;',
  '        ListNode curr = slow;',
  '        while (curr != null) {',
  '            ListNode next = curr.next;',
  '            curr.next = prev;',
  '            prev = curr;',
  '            curr = next;',
  '        }',
  '        ListNode left = head;',
  '        ListNode right = prev;',
  '        while (right != null) {',
  '            if (left.val != right.val) {',
  '                return false;',
  '            }',
  '            left = left.next;',
  '            right = right.next;',
  '        }',
  '        return true;',
  '    }',
  '}'
];

const CODE_ARRAY = [
  'class Solution {',
  '    public boolean isPalindrome(ListNode head) {',
  '        List<Integer> vals = new ArrayList<>();',
  '        ListNode node = head;',
  '        while (node != null) {',
  '            vals.add(node.val);',
  '            node = node.next;',
  '        }',
  '        int left = 0, right = vals.size() - 1;',
  '        while (left < right) {',
  '            if (!vals.get(left).equals(vals.get(right))) {',
  '                return false;',
  '            }',
  '            left++;',
  '            right--;',
  '        }',
  '        return true;',
  '    }',
  '}'
];

function buildReverseHalf() {
  const states = [];
  const ids = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];

  function makeNodes(classes) {
    const nodes = {};
    ids.forEach(function (id, index) {
      nodes[id] = {
        x: XS[index],
        y: Y,
        state: (classes && classes[id]) || 'idle'
      };
    });
    return nodes;
  }

  function makeEdges(mode) {
    const edges = [
      { from: 'n1', to: 'n2', kind: 'fwd' },
      { from: 'n2', to: 'n3', kind: 'fwd' },
      { from: 'n3', to: 'n4', kind: 'fwd' }
    ];
    if (mode === 'original') {
      edges.push({ from: 'n4', to: 'n5', kind: 'fwd' });
      edges.push({ from: 'n5', to: 'n6', kind: 'fwd' });
    } else if (mode === 'rev5') {
      edges.push({ from: 'n5', to: 'n4', kind: 'rev' });
    } else if (mode === 'rev6') {
      edges.push({ from: 'n5', to: 'n4', kind: 'rev' });
      edges.push({ from: 'n6', to: 'n5', kind: 'rev' });
    }
    return edges;
  }

  function nullPtr(key, text, cls) {
    return { key: key, text: text, cls: cls, node: null, unboundX: NULL_X, yRef: 'n6' };
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options.classes),
      edges: makeEdges(options.edges || 'original'),
      pointers: options.pointers,
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain
    });
  }

  push({
    pointers: [
      { key: 'slow', text: 'slow = 1', cls: 'slow', node: 'n1' },
      { key: 'fast', text: 'fast = 1', cls: 'fast', node: 'n1' }
    ],
    hud: { label: '阶段', value: '寻找中点' },
    line: [3],
    explain: '初始化：<code>slow</code> 与 <code>fast</code> 都指向头节点。fast 每次走两步，slow 每次走一步。'
  });

  push({
    classes: { n2: 'active', n3: 'ahead' },
    pointers: [
      { key: 'slow', text: 'slow = 2', cls: 'slow', node: 'n2' },
      { key: 'fast', text: 'fast = 3', cls: 'fast', node: 'n3' }
    ],
    hud: { label: '快慢指针', value: '移动 1 次' },
    line: [4, 5, 6],
    explain: '第一轮：slow 走到第 2 个节点，fast 走到第 3 个节点；fast 的后继仍然存在，继续循环。'
  });

  push({
    classes: { n3: 'active', n5: 'ahead' },
    pointers: [
      { key: 'slow', text: 'slow = 3', cls: 'slow', node: 'n3' },
      { key: 'fast', text: 'fast = 2', cls: 'fast', node: 'n5' }
    ],
    hud: { label: '快慢指针', value: '移动 2 次' },
    line: [4, 5, 6],
    explain: '第二轮：slow 走到第 3 个节点，fast 越过一个节点到达第 5 个节点；fast 的后继仍然存在。'
  });

  push({
    classes: { n4: 'active' },
    pointers: [
      { key: 'slow', text: 'slow = 3', cls: 'slow', node: 'n4' },
      nullPtr('fast', 'fast = null', 'fast')
    ],
    hud: { label: '中点', value: 'slow = 第 4 个节点' },
    line: [4, 5, 6],
    explain: '第三轮：slow 走到第 4 个节点，fast 越过尾部变为 null，循环结束。后半段从第 4 个节点开始。'
  });

  push({
    classes: { n4: 'active' },
    pointers: [
      nullPtr('prev', 'prev = null', 'prev'),
      { key: 'curr', text: 'curr = 3', cls: 'curr', node: 'n4' }
    ],
    hud: { label: '阶段', value: '反转后半段' },
    line: [8, 9],
    explain: 'prev 置空，curr 指向后半段起点（第 4 个节点），准备原地反转后半段。'
  });

  push({
    classes: { n4: 'active', n5: 'ahead' },
    pointers: [
      nullPtr('prev', 'prev = null', 'prev'),
      { key: 'curr', text: 'curr = 3', cls: 'curr', node: 'n4' },
      { key: 'next', text: 'next = 2', cls: 'next', node: 'n5' }
    ],
    hud: { label: '反转进度', value: '0 / 3' },
    line: [11],
    explain: '先保存 <code>next</code>，防止反转指针后丢失后半段的剩余节点。'
  });

  push({
    classes: { n4: 'done active' },
    edges: 'cut',
    pointers: [
      nullPtr('prev', 'prev = null', 'prev'),
      { key: 'curr', text: 'curr = 3', cls: 'curr', node: 'n4' },
      { key: 'next', text: 'next = 2', cls: 'next', node: 'n5' }
    ],
    hud: { label: '反转进度', value: '1 / 3' },
    line: [12],
    explain: '<code>curr.next = prev</code>：第 4 个节点的 next 置为 null，后半段在这里断开。'
  });

  push({
    classes: { n4: 'done', n5: 'active' },
    edges: 'cut',
    pointers: [
      { key: 'prev', text: 'prev = 3', cls: 'prev', node: 'n4' },
      { key: 'curr', text: 'curr = 2', cls: 'curr', node: 'n5' }
    ],
    hud: { label: '反转进度', value: '1 / 3' },
    line: [13, 14],
    explain: 'prev 后移到第 4 个节点，curr 后移到第 5 个节点。'
  });

  push({
    classes: { n5: 'active', n6: 'ahead' },
    edges: 'cut',
    pointers: [
      { key: 'prev', text: 'prev = 3', cls: 'prev', node: 'n4' },
      { key: 'curr', text: 'curr = 2', cls: 'curr', node: 'n5' },
      { key: 'next', text: 'next = 1', cls: 'next', node: 'n6' }
    ],
    hud: { label: '反转进度', value: '1 / 3' },
    line: [11],
    explain: '保存第 5 个节点的后继：<code>next = 第 6 个节点</code>。'
  });

  push({
    classes: { n5: 'done active' },
    edges: 'rev5',
    pointers: [
      { key: 'prev', text: 'prev = 3', cls: 'prev', node: 'n4' },
      { key: 'curr', text: 'curr = 2', cls: 'curr', node: 'n5' },
      { key: 'next', text: 'next = 1', cls: 'next', node: 'n6' }
    ],
    hud: { label: '反转进度', value: '2 / 3' },
    line: [12],
    explain: '<code>curr.next = prev</code>：第 5 个节点指向第 4 个节点。'
  });

  push({
    classes: { n5: 'done', n6: 'active' },
    edges: 'rev5',
    pointers: [
      { key: 'prev', text: 'prev = 2', cls: 'prev', node: 'n5' },
      { key: 'curr', text: 'curr = 1', cls: 'curr', node: 'n6' }
    ],
    hud: { label: '反转进度', value: '2 / 3' },
    line: [13, 14],
    explain: 'prev 后移到第 5 个节点，curr 后移到第 6 个节点。'
  });

  push({
    classes: { n6: 'active' },
    edges: 'rev5',
    pointers: [
      { key: 'prev', text: 'prev = 2', cls: 'prev', node: 'n5' },
      { key: 'curr', text: 'curr = 1', cls: 'curr', node: 'n6' },
      nullPtr('next', 'next = null', 'next')
    ],
    hud: { label: '反转进度', value: '2 / 3' },
    line: [11],
    explain: '第 6 个节点没有后继，记为 <code>next = null</code>。'
  });

  push({
    classes: { n6: 'done active' },
    edges: 'rev6',
    pointers: [
      { key: 'prev', text: 'prev = 2', cls: 'prev', node: 'n5' },
      { key: 'curr', text: 'curr = 1', cls: 'curr', node: 'n6' },
      nullPtr('next', 'next = null', 'next')
    ],
    hud: { label: '反转进度', value: '3 / 3' },
    line: [12],
    explain: '<code>curr.next = prev</code>：第 6 个节点指向第 5 个节点，后半段的指针全部反转。'
  });

  push({
    classes: { n4: 'done', n5: 'done', n6: 'done new-head' },
    edges: 'rev6',
    pointers: [
      { key: 'prev', text: 'prev = 1', cls: 'prev', node: 'n6' },
      nullPtr('curr', 'curr = null', 'curr')
    ],
    hud: { label: '反转进度', value: '3 / 3' },
    line: [13, 14],
    explain: 'prev 后移到第 6 个节点，curr 变为 null，反转结束；第 6 个节点成为后半段的新头。'
  });

  push({
    classes: { n1: 'active', n4: 'done', n5: 'done', n6: 'ahead' },
    edges: 'rev6',
    pointers: [
      { key: 'left', text: 'left = 1', cls: 'left', node: 'n1' },
      { key: 'right', text: 'right = 1', cls: 'right', node: 'n6' }
    ],
    hud: { label: '阶段', value: '逐一比较' },
    line: [10, 16, 17],
    explain: '反转循环结束。left 指向前半段头节点，right 指向反转后后半段的头节点。'
  });

  push({
    classes: { n1: 'done', n2: 'active', n4: 'done', n5: 'ahead', n6: 'done' },
    edges: 'rev6',
    pointers: [
      { key: 'left', text: 'left = 2', cls: 'left', node: 'n2' },
      { key: 'right', text: 'right = 2', cls: 'right', node: 'n5' }
    ],
    hud: { label: '比较进度', value: '1 / 3' },
    line: [18, 19, 22, 23],
    explain: '第 1 对：1 == 1，相等；left 右移、right 左移，继续比较下一对。'
  });

  push({
    classes: { n1: 'done', n2: 'done', n3: 'active', n4: 'ahead', n5: 'done', n6: 'done' },
    edges: 'rev6',
    pointers: [
      { key: 'left', text: 'left = 3', cls: 'left', node: 'n3' },
      { key: 'right', text: 'right = 3', cls: 'right', node: 'n4' }
    ],
    hud: { label: '比较进度', value: '2 / 3' },
    line: [18, 19, 22, 23],
    explain: '第 2 对：2 == 2，相等；left 右移、right 左移，继续比较最后一对。'
  });

  push({
    classes: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    edges: 'rev6',
    pointers: [
      { key: 'left', text: 'left = 3', cls: 'left', node: 'n4' },
      nullPtr('right', 'right = null', 'right')
    ],
    hud: { label: '比较进度', value: '3 / 3' },
    line: [18, 19, 22, 23],
    explain: '第 3 对：3 == 3，相等；再移动一步后 right == null，后半段比较完毕。'
  });

  push({
    classes: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    edges: 'rev6',
    pointers: [],
    hud: { label: '结果', value: 'true' },
    line: [25],
    explain: '所有对应位置都相等，链表是回文链表，返回 <code>true</code>。'
  });

  return states;
}

function buildArrayCopy() {
  const states = [];
  const listIds = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];
  const cellIds = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'];

  function makeNodes(options) {
    const nodes = {};
    listIds.forEach(function (id, index) {
      nodes[id] = {
        x: XS_ARRAY[index],
        y: Y_LIST,
        state: (options.list && options.list[id]) || 'idle'
      };
    });
    cellIds.forEach(function (id, index) {
      nodes[id] = {
        x: XS_ARRAY[index],
        y: Y_ARRAY,
        state: (options.cells && options.cells[id]) || 'idle is-hidden'
      };
    });
    return nodes;
  }

  function listNullPtr(key, text, cls) {
    return { key: key, text: text, cls: cls, node: null, unboundX: 93, yRef: 'n6' };
  }

  function push(options) {
    states.push({
      nodes: makeNodes(options),
      edges: [
        { from: 'n1', to: 'n2', kind: 'fwd' },
        { from: 'n2', to: 'n3', kind: 'fwd' },
        { from: 'n3', to: 'n4', kind: 'fwd' },
        { from: 'n4', to: 'n5', kind: 'fwd' },
        { from: 'n5', to: 'n6', kind: 'fwd' }
      ],
      pointers: options.pointers,
      frames: [],
      hud: options.hud,
      line: options.line,
      explain: options.explain
    });
  }

  push({
    pointers: [{ key: 'node', text: 'node = 1', cls: 'curr', node: 'n1' }],
    hud: { label: '复制进度', value: '0 / 6' },
    line: [3, 4],
    explain: '新建动态数组 <code>vals</code>，node 指向链表头节点，准备逐个复制节点值。'
  });

  push({
    list: { n1: 'done' },
    cells: { a1: 'active' },
    pointers: [{ key: 'node', text: 'node = 2', cls: 'curr', node: 'n2' }],
    hud: { label: '复制进度', value: '1 / 6' },
    line: [6, 7],
    explain: '把第 1 个节点的值 1 追加到 vals，node 后移到第 2 个节点。'
  });

  push({
    list: { n1: 'done', n2: 'done' },
    cells: { a1: 'done', a2: 'active' },
    pointers: [{ key: 'node', text: 'node = 3', cls: 'curr', node: 'n3' }],
    hud: { label: '复制进度', value: '2 / 6' },
    line: [6, 7],
    explain: '把第 2 个节点的值 2 追加到数组末尾，node 后移到第 3 个节点。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done' },
    cells: { a1: 'done', a2: 'done', a3: 'active' },
    pointers: [{ key: 'node', text: 'node = 3', cls: 'curr', node: 'n4' }],
    hud: { label: '复制进度', value: '3 / 6' },
    line: [6, 7],
    explain: '把第 3 个节点的值 3 追加到数组末尾，node 后移到第 4 个节点。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done' },
    cells: { a1: 'done', a2: 'done', a3: 'done', a4: 'active' },
    pointers: [{ key: 'node', text: 'node = 2', cls: 'curr', node: 'n5' }],
    hud: { label: '复制进度', value: '4 / 6' },
    line: [6, 7],
    explain: '把第 4 个节点的值 3 追加到数组末尾，node 后移到第 5 个节点。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done' },
    cells: { a1: 'done', a2: 'done', a3: 'done', a4: 'done', a5: 'active' },
    pointers: [{ key: 'node', text: 'node = 1', cls: 'curr', node: 'n6' }],
    hud: { label: '复制进度', value: '5 / 6' },
    line: [6, 7],
    explain: '把第 5 个节点的值 2 追加到数组末尾，node 后移到第 6 个节点。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    cells: { a1: 'done', a2: 'done', a3: 'done', a4: 'done', a5: 'done', a6: 'active' },
    pointers: [listNullPtr('node', 'node = null', 'curr')],
    hud: { label: '复制进度', value: '6 / 6' },
    line: [6, 7],
    explain: '把最后一个值 1 追加到数组末尾；node 变为 null。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    cells: { a1: 'done', a2: 'done', a3: 'done', a4: 'done', a5: 'done', a6: 'done' },
    pointers: [listNullPtr('node', 'node = null', 'curr')],
    hud: { label: '数组 vals', value: '[1, 2, 3, 3, 2, 1]' },
    line: [5],
    explain: 'node == null，复制结束；vals = [1, 2, 3, 3, 2, 1]。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    cells: { a1: 'active', a2: 'done', a3: 'done', a4: 'done', a5: 'done', a6: 'ahead' },
    pointers: [
      { key: 'left', text: 'left = 0', cls: 'left', node: 'a1' },
      { key: 'right', text: 'right = 5', cls: 'right', node: 'a6' }
    ],
    hud: { label: '比较进度', value: '0 / 3' },
    line: [9],
    explain: 'left 指向数组首元素，right 指向数组末元素，开始向中间比较。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    cells: { a1: 'done', a2: 'active', a3: 'done', a4: 'done', a5: 'ahead', a6: 'done' },
    pointers: [
      { key: 'left', text: 'left = 1', cls: 'left', node: 'a2' },
      { key: 'right', text: 'right = 4', cls: 'right', node: 'a5' }
    ],
    hud: { label: '比较进度', value: '1 / 3' },
    line: [11, 14, 15],
    explain: 'vals[0] == vals[5]（1 == 1）；left++、right--，指针向中间收拢。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    cells: { a1: 'done', a2: 'done', a3: 'active', a4: 'ahead', a5: 'done', a6: 'done' },
    pointers: [
      { key: 'left', text: 'left = 2', cls: 'left', node: 'a3' },
      { key: 'right', text: 'right = 3', cls: 'right', node: 'a4' }
    ],
    hud: { label: '比较进度', value: '2 / 3' },
    line: [11, 14, 15],
    explain: 'vals[1] == vals[4]（2 == 2）；指针继续向中间收拢。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    cells: { a1: 'done', a2: 'done', a3: 'done', a4: 'done', a5: 'done', a6: 'done' },
    pointers: [
      { key: 'left', text: 'left = 3', cls: 'left', node: 'a4' },
      { key: 'right', text: 'right = 2', cls: 'right', node: 'a3' }
    ],
    hud: { label: '比较进度', value: '3 / 3' },
    line: [11, 14, 15],
    explain: 'vals[2] == vals[3]（3 == 3）；指针交叉后 left > right，比较循环结束。'
  });

  push({
    list: { n1: 'done', n2: 'done', n3: 'done', n4: 'done', n5: 'done', n6: 'done' },
    cells: { a1: 'done', a2: 'done', a3: 'done', a4: 'done', a5: 'done', a6: 'done' },
    pointers: [],
    hud: { label: '结果', value: 'true' },
    line: [10, 17],
    explain: '所有对应位置都相等，链表是回文链表，返回 <code>true</code>。'
  });

  return states;
}

export default {
  id: 234,
  slug: 'palindrome-linked-list',
  title: '回文链表',
  englishTitle: 'Palindrome Linked List',
  difficulty: '简单',
  tags: ['链表', '双指针', '栈'],
  example: {
    input: '1 → 2 → 3 → 3 → 2 → 1',
    output: 'true'
  },
  solutions: [
    {
      id: 'reverse-half',
      num: '01',
      tabLabel: '反转后半',
      tabSmall: 'O(1) 空间',
      title: '快慢指针 + 反转后半',
      sub: 'slow 找中点 / 原地反转 / 双指针比对',
      file: '方法一 / reverse-half',
      time: 'O(n)',
      space: 'O(1)',
      idea: 'slow 定位后半段起点，原地反转后半段后与前半段逐一比对。',
      speed: 950,
      legend: [{ kind: 'fwd', label: '原始 next' }, { kind: 'rev', label: '已反转' }],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'n1', value: 1 },
          { id: 'n2', value: 2 },
          { id: 'n3', value: 3 },
          { id: 'n4', value: 3 },
          { id: 'n5', value: 2 },
          { id: 'n6', value: 1 }
        ],
        rowLabels: []
      },
      code: CODE_REVERSE_HALF,
      states: buildReverseHalf()
    },
    {
      id: 'array-copy',
      num: '02',
      tabLabel: '数组双指针',
      tabSmall: 'O(n) 空间',
      title: '拷贝到数组再比对',
      sub: '先复制节点值 / 首尾双指针向中间',
      file: '方法二 / array',
      time: 'O(n)',
      space: 'O(n)',
      idea: '把节点值依次复制到数组，再用首尾指针向中间比较。',
      speed: 900,
      legend: [{ kind: 'fwd', label: '原始 next' }],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'n1', value: 1 },
          { id: 'n2', value: 2 },
          { id: 'n3', value: 3 },
          { id: 'n4', value: 3 },
          { id: 'n5', value: 2 },
          { id: 'n6', value: 1 },
          { id: 'a1', value: 1 },
          { id: 'a2', value: 2 },
          { id: 'a3', value: 3 },
          { id: 'a4', value: 3 },
          { id: 'a5', value: 2 },
          { id: 'a6', value: 1 }
        ],
        rowLabels: [
          { text: '链表', top: Y_LIST, cls: 'origin-label' },
          { text: '数组 vals', top: Y_ARRAY, cls: 'new-label' }
        ]
      },
      code: CODE_ARRAY,
      states: buildArrayCopy()
    }
  ]
};
