const X = [26, 42, 58, 74];
const Y = 54;

const CODE = [
  'class Solution {',
  '    public boolean hasCycle(ListNode head) {',
  '        ListNode slow = head;',
  '        ListNode fast = head;',
  '        while (fast != null && fast.next != null) {',
  '            slow = slow.next;',
  '            fast = fast.next.next;',
  '            if (slow == fast) {',
  '                return true;',
  '            }',
  '        }',
  '        return false;',
  '    }',
  '}'
];

const VALUES = [3, 2, 0, -4];

function makeStates() {
  const moves = [
    { slow: 0, fast: 0, index: 0, meet: false },
    { slow: 1, fast: 2, index: 1, meet: false },
    { slow: 2, fast: 1, index: 2, meet: false },
    { slow: 3, fast: 3, index: 3, meet: true }
  ];

  return moves.map(function (step) {
    const nodes = {};
    for (let i = 0; i < 4; i++) {
      const focused = i === step.slow || i === step.fast;
      nodes['n' + (i + 1)] = {
        x: X[i],
        y: Y,
        state: focused ? 'active' : 'idle'
      };
    }

    const pointers = [
      {
        key: 'slow',
        text: 'slow = ' + VALUES[step.slow],
        cls: 'slow',
        node: 'n' + (step.slow + 1)
      },
      {
        key: 'fast',
        text: 'fast = ' + VALUES[step.fast],
        cls: 'fast',
        node: 'n' + (step.fast + 1)
      }
    ];

    let explain;
    let line;
    let hud;
    if (step.index === 0) {
      line = [3, 4];
      hud = { label: '移动次数', value: '0 / 3' };
      explain = '初始化：<code>slow</code> 与 <code>fast</code> 都指向头节点 3。快指针每轮走两步，慢指针走一步。';
    } else if (step.index === 3) {
      line = [8, 9];
      hud = { label: '相遇', value: 'true' };
      explain = '第 3 次移动：<code>slow</code> 与 <code>fast</code> 都到达节点 -4，指针相遇，返回 <code>true</code>。';
    } else if (step.index === 1) {
      line = [6, 7];
      hud = { label: '移动次数', value: '1 / 3' };
      explain = '第 1 次移动：slow 到节点 2，fast 到节点 0。值不同，继续前进。';
    } else {
      line = [6, 7];
      hud = { label: '移动次数', value: '2 / 3' };
      explain = '第 2 次移动：慢指针到节点 0，快指针沿环回到节点 2。继续检查。';
    }

    return {
      nodes,
      edges: [
        { from: 'n1', to: 'n2', kind: 'fwd' },
        { from: 'n2', to: 'n3', kind: 'fwd' },
        { from: 'n3', to: 'n4', kind: 'fwd' },
        { from: 'n4', to: 'n2', kind: 'rev' }
      ],
      pointers,
      frames: [],
      hud,
      line,
      explain
    };
  });
}

export default {
  id: 141,
  slug: 'linked-list-cycle',
  title: '环形链表',
  englishTitle: 'Linked List Cycle',
  difficulty: '简单',
  tags: ['链表', '双指针'],
  example: {
    input: '3 → 2 → 0 → -4（尾节点回到 2）',
    output: 'true'
  },
  solutions: [
    {
      id: 'floyd',
      num: '01',
      tabLabel: '快慢指针',
      tabSmall: 'Floyd',
      title: '快慢指针判环',
      sub: 'Floyd 龟兔赛跑 / 相遇即有环',
      file: '方法一 / 快慢指针',
      time: 'O(n)',
      space: 'O(1)',
      idea: '快指针走两步，慢指针走一步；有环必相遇。',
      speed: 1050,
      legend: [
        { kind: 'fwd', label: 'next' },
        { kind: 'rev', label: '环回边' }
      ],
      scene: {
        type: 'linked-list',
        nodes: [
          { id: 'n1', value: 3 },
          { id: 'n2', value: 2 },
          { id: 'n3', value: 0 },
          { id: 'n4', value: -4 }
        ],
        rowLabels: []
      },
      code: CODE,
      states: makeStates()
    }
  ]
};
