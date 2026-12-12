const SUPPORTED_SCENES = new Set(['linked-list', 'array', 'binary-tree', 'bars']);
const EDGE_KINDS = new Set(['fwd', 'rev', 'built']);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ValidationError extends Error {
  constructor(problems) {
    super('题目数据校验失败：\n' + problems.join('\n'));
    this.name = 'ValidationError';
    this.problems = problems;
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateProblem(problem, options) {
  const source = (options && options.file) || 'unknown content';
  const errors = [];

  function error(path, message) {
    errors.push('[' + source + '] ' + path + ' ' + message);
  }

  if (!isObject(problem)) {
    throw new ValidationError(['[' + source + '] 默认导出必须是对象']);
  }

  if (!Number.isInteger(problem.id) || problem.id <= 0) error('meta.id', '必须是正整数');
  if (!hasText(problem.slug) || !SLUG_RE.test(problem.slug)) error('meta.slug', '必须是 kebab-case');
  if (!hasText(problem.title)) error('meta.title', '不能为空');
  if (!hasText(problem.difficulty)) error('meta.difficulty', '不能为空');
  if (!Array.isArray(problem.tags)) error('meta.tags', '必须是数组');
  if (problem.example != null) {
    if (!isObject(problem.example)) error('meta.example', '必须是对象');
    else {
      if (!hasText(problem.example.input)) error('meta.example.input', '不能为空');
      if (!hasText(problem.example.output)) error('meta.example.output', '不能为空');
    }
  }

  if (!Array.isArray(problem.solutions) || problem.solutions.length === 0) {
    error('solutions', '至少需要一个解法');
  } else {
    const solutionIds = new Set();
    problem.solutions.forEach((solution, si) => {
      const sp = 'solutions[' + si + ']';
      if (!isObject(solution)) {
        error(sp, '必须是对象');
        return;
      }
      if (!hasText(solution.id)) error(sp + '.id', '不能为空');
      else if (solutionIds.has(solution.id)) error(sp + '.id', '重复');
      else solutionIds.add(solution.id);

      ['num', 'tabLabel', 'tabSmall', 'title', 'sub', 'file', 'time', 'space', 'idea'].forEach(function (key) {
        if (!hasText(solution[key])) error(sp + '.' + key, '不能为空');
      });

      if (!Array.isArray(solution.code) || solution.code.length === 0) {
        error(sp + '.code', '至少需要一行代码');
      }
      const codeLen = Array.isArray(solution.code) ? solution.code.length : 0;

      if (solution.cases != null) {
        if (!Array.isArray(solution.cases) || solution.cases.length === 0) {
          error(sp + '.cases', '必须是非空数组');
        } else {
          solution.cases.forEach((caseData, ci) => {
            const cp = sp + '.cases[' + ci + ']';
            if (!isObject(caseData)) {
              error(cp, '必须是对象');
              return;
            }
            if (!hasText(caseData.input)) error(cp + '.input', '不能为空');
            if (!hasText(caseData.output)) error(cp + '.output', '不能为空');
            if (caseData.label != null && !hasText(caseData.label)) error(cp + '.label', '不能为空');
            validateSceneStates(cp, caseData.scene, caseData.states, codeLen, error);
          });
        }
      } else {
        validateSceneStates(sp, solution.scene, solution.states, codeLen, error);
      }

      if (Array.isArray(solution.legend)) {
        solution.legend.forEach((item, li) => {
          if (!isObject(item) || !hasText(item.kind) || !hasText(item.label)) {
            error(sp + '.legend[' + li + ']', '需要 kind 和 label');
          }
        });
      }
    });
  }

  if (errors.length) throw new ValidationError(errors);
}

function validateSceneStates(prefix, scene, states, codeLen, error) {
  const nodeIds = new Set();

  if (!isObject(scene)) {
    error(prefix + '.scene', '必须是对象');
  } else {
    if (!SUPPORTED_SCENES.has(scene.type)) {
      error(prefix + '.scene.type', '不支持：' + scene.type);
    }
    if (!Array.isArray(scene.nodes) || scene.nodes.length === 0) {
      error(prefix + '.scene.nodes', '至少需要一个节点');
    }
    if (scene.rowLabels != null && !Array.isArray(scene.rowLabels)) {
      error(prefix + '.scene.rowLabels', '必须是数组');
    }
    if (Array.isArray(scene.nodes)) {
      scene.nodes.forEach((node, ni) => {
        if (!isObject(node) || !hasText(node.id)) {
          error(prefix + '.scene.nodes[' + ni + ']', '需要 id');
          return;
        }
        if (nodeIds.has(node.id)) error(prefix + '.scene.nodes[' + ni + '].id', '重复：' + node.id);
        nodeIds.add(node.id);
      });
    }
  }

  if (!Array.isArray(states) || states.length === 0) {
    error(prefix + '.states', '至少需要一个动画步骤');
    return;
  }

  states.forEach((state, sti) => {
    const stp = prefix + '.states[' + sti + ']';
    if (!isObject(state)) {
      error(stp, '必须是对象');
      return;
    }
    if (!hasText(state.explain)) error(stp + '.explain', '不能为空');
    if (!isObject(state.hud) || !hasText(state.hud.label) || !hasText(state.hud.value)) {
      error(stp + '.hud', '需要 label 和 value');
    }
    if (!isObject(state.nodes) || Object.keys(state.nodes).length === 0) {
      error(stp + '.nodes', '至少需要一个节点状态');
    } else {
      Object.keys(state.nodes).forEach(function (id) {
        if (!nodeIds.has(id)) error(stp + '.nodes.' + id, '引用了未声明的节点');
      });
    }
    if (!Array.isArray(state.edges)) error(stp + '.edges', '必须是数组');
    else {
      state.edges.forEach(function (edge, ei) {
        if (!isObject(edge) || !nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
          error(stp + '.edges[' + ei + ']', 'from/to 必须引用已声明节点');
        } else if (!EDGE_KINDS.has(edge.kind)) {
          error(stp + '.edges[' + ei + '].kind', '不支持：' + edge.kind);
        }
      });
    }
    if (!Array.isArray(state.pointers)) error(stp + '.pointers', '必须是数组');
    else {
      const keys = new Set();
      state.pointers.forEach(function (pointer, pi) {
        if (!isObject(pointer) || !hasText(pointer.key) || !hasText(pointer.text) || !hasText(pointer.cls)) {
          error(stp + '.pointers[' + pi + ']', '需要 key、text、cls');
          return;
        }
        if (keys.has(pointer.key)) error(stp + '.pointers[' + pi + '].key', '重复：' + pointer.key);
        keys.add(pointer.key);
        if (pointer.node != null && !nodeIds.has(pointer.node)) {
          error(stp + '.pointers[' + pi + '].node', '引用未声明节点：' + pointer.node);
        }
        if (pointer.node == null && pointer.unboundX == null && pointer.yPct == null) {
          error(stp + '.pointers[' + pi + ']', '未绑定节点时必须提供 unboundX 或 yPct');
        }
      });
    }
    if (state.frames != null && !Array.isArray(state.frames)) {
      error(stp + '.frames', '必须是数组');
    }
    if (state.water != null) {
      if (!isObject(state.water)) {
        error(stp + '.water', '必须是对象');
      } else {
        Object.keys(state.water).forEach(function (id) {
          if (!nodeIds.has(id)) error(stp + '.water.' + id, '引用了未声明的节点');
          else if (typeof state.water[id] !== 'number' || !isFinite(state.water[id]) || state.water[id] < 0) {
            error(stp + '.water.' + id, '必须是非负数字');
          }
        });
      }
    }
    if (state.map != null) {
      if (!isObject(state.map)) {
        error(stp + '.map', '必须是对象');
      } else {
        if (state.map.title != null && !hasText(state.map.title)) error(stp + '.map.title', '不能为空');
        if (!Array.isArray(state.map.entries)) {
          error(stp + '.map.entries', '必须是数组');
        } else {
          state.map.entries.forEach(function (entry, mi) {
            if (!isObject(entry) || !hasText(entry.key) || !hasText(entry.value)) {
              error(stp + '.map.entries[' + mi + ']', '需要 key 和 value 文本');
            }
          });
        }
      }
    }
    if (!Array.isArray(state.line)) error(stp + '.line', '必须是数组');
    else {
      state.line.forEach(function (line) {
        if (!Number.isInteger(line) || line < 1 || line > codeLen) {
          error(stp + '.line', '代码行越界：' + line);
        }
      });
    }
  });
}
