function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function difficultyClass(difficulty) {
  if (difficulty === '简单' || difficulty === 'Easy') return 'easy';
  if (difficulty === '中等' || difficulty === 'Medium') return 'medium';
  if (difficulty === '困难' || difficulty === 'Hard') return 'hard';
  return 'tag';
}

function formatStep(index, total) {
  return '步骤 <b>' + String(index + 1).padStart(2, '0') + '</b> / ' + String(total).padStart(2, '0');
}

function renderCodeLines(solution, activeLines) {
  var active = new Set(activeLines || []);
  return solution.code.map(function (line, i) {
    var lineNo = i + 1;
    return '<div class="code-line' + (active.has(lineNo) ? ' active' : '') + '" data-line="' + lineNo + '">' +
      '<span class="ln">' + lineNo + '</span>' +
      '<span class="ct">' + escapeHtml(line) + '</span>' +
    '</div>';
  }).join('');
}

function renderTabs(solutions) {
  return solutions.map(function (solution, i) {
    return '<button class="tab' + (i === 0 ? ' active' : '') + '" role="tab" data-index="' + i + '" id="tab-' + i + '" aria-selected="' + (i === 0) + '" aria-controls="stage" tabindex="' + (i === 0 ? 0 : -1) + '">' +
      '<span class="tab-index">' + escapeHtml(solution.num) + '</span>' +
      '<span class="tab-copy"><b>' + escapeHtml(solution.tabLabel) + '</b><small>' + escapeHtml(solution.tabSmall) + '</small></span>' +
    '</button>';
  }).join('');
}

function renderTags(problem) {
  var difficulty = difficultyClass(problem.difficulty);
  var html = '<span class="pill pill-' + difficulty + '">' + escapeHtml(problem.difficulty) + '</span>';
  (problem.tags || []).forEach(function (tag) {
    html += '<span class="pill pill-tag">' + escapeHtml(tag) + '</span>';
  });
  return html;
}

function renderExample(problem) {
  var example = problem.example;
  if (!example) return escapeHtml(problem.englishTitle || '');
  var first = problem.solutions && problem.solutions[0];
  var hasMultipleCases = first && Array.isArray(first.cases) && first.cases.length > 1;
  var label = hasMultipleCases ? '用例 1' : '示例';
  return '<span>' + escapeHtml(problem.englishTitle || '') + '</span>' +
    '<span class="dot-sep" aria-hidden="true"></span>' +
    '<span><span id="exampleLabel">' + escapeHtml(label) + '</span> <span class="nums" id="exampleInput">' + escapeHtml(example.input) + '</span></span>' +
    '<span class="arrow">→</span>' +
    '<span>输出 <b class="nums" id="exampleOutput">' + escapeHtml(example.output) + '</b></span>';
}

export function renderProblemPage(problem) {
  var first = problem.solutions[0];
  var firstCase = (Array.isArray(first.cases) && first.cases[0]) || first;
  var firstState = firstCase.states[0];
  var tabMarkup = renderTabs(problem.solutions);
  var tags = renderTags(problem);
  var example = renderExample(problem);
  var initialCode = renderCodeLines(first, firstState.line);
  var serialized = JSON.stringify(problem).replace(/</g, '\u003c');
  var initialStep = formatStep(0, firstCase.states.length);
  var description = (problem.englishTitle || problem.title) + ' / ' + problem.difficulty + ' / ' +
    (problem.tags || []).join(' / ') + ' / 交互动画与 Java 题解。';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(problem.id)}. ${escapeHtml(problem.title)} | LeetCode Hot 100 动画题解</title>
<meta name="description" content="${escapeHtml(description)}" />
<meta name="theme-color" content="#f5f7fb" />
<style>html{background:#f5f7fb;}</style>
<link rel="icon" type="image/svg+xml" href="../assets/favicons/favicon-tree.svg" />
<link rel="stylesheet" href="../assets/problem.css" />
</head>
<body>
<div class="app">
  <header class="topbar">
    <div class="brand">
      <a class="brand-mark" href="../index.html" title="返回 Hot 100 题目列表" aria-label="返回 Hot 100 题目列表">
        <img src="../assets/leetcode-logo.png" alt="LeetCode" />
      </a>
      <div class="brand-copy">
        <div class="title-row">
          <h1>${escapeHtml(problem.id)}. ${escapeHtml(problem.title)}</h1>
          ${tags}
        </div>
        <p class="problem-sub">${example}</p>
      </div>
    </div>
    <nav class="tabs" id="tabs" role="tablist" aria-label="选择解法">${tabMarkup}</nav>
  </header>

  <main class="workspace">
    <section class="panel viz-card" aria-label="算法动画演示">
      <div class="viz-head">
        <div class="method-head">
          <span class="method-num" id="methodNum">${escapeHtml(first.num)}</span>
          <div class="method-copy">
            <h2 id="methodTitle">${escapeHtml(first.title)}</h2>
            <p id="methodSub">${escapeHtml(first.sub)}</p>
          </div>
        </div>
        <span class="step-pill" id="stepPill">${initialStep}</span>
      </div>

      <div class="case-bar" id="caseBar" hidden>
        <span class="case-kicker">用例</span>
        <div class="case-scroller" id="caseScroller">
          <button class="case-arrow prev" id="casePrev" type="button" title="向左滚动用例" aria-label="向左滚动用例" disabled>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3.2L5.4 8L10 12.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="case-options" id="caseOptions" role="tablist" aria-label="选择用例"></div>
          <button class="case-arrow next" id="caseNext" type="button" title="向右滚动用例" aria-label="向右滚动用例" disabled>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.2L10.6 8L6 12.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </div>

      <div class="stage-wrap">
        <div class="stage" id="stage" aria-label="算法动画画布"></div>
      </div>

      <div class="insight">
        <p id="explain" aria-live="polite">${firstState.explain || ''}</p>
      </div>

      <div class="controls">
        <button class="ctrl-btn icon-only" id="btnReset" title="重置动画" aria-label="重置动画">
          <span class="btn-ico">
            <svg viewBox="0 0 16 16" fill="none"><path d="M3.1 6.4A5 5 0 1 1 3 9.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/><path d="M3.2 2.9v3.7h3.7" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        </button>
        <button class="ctrl-btn" id="btnPrev" title="上一步">
          <span class="btn-ico">
            <svg viewBox="0 0 16 16" fill="none"><path d="M10 3.2L5.4 8L10 12.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
          上一步
        </button>
        <button class="ctrl-btn primary" id="btnPlay" title="播放 / 暂停">
          <span class="btn-ico" id="playIcon">
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.8 2.7c0-.5.55-.8.98-.55l7.1 4.75c.4.27.4.85 0 1.12l-7.1 4.75a.65.65 0 0 1-.98-.55V2.7Z"/></svg>
          </span>
          <span id="playLabel">播放</span>
        </button>
        <button class="ctrl-btn" id="btnNext" title="下一步">
          下一步
          <span class="btn-ico">
            <svg viewBox="0 0 16 16" fill="none"><path d="M6 3.2L10.6 8L6 12.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        </button>
        <div class="progress-track" role="progressbar" aria-label="动画进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="progressTrack">
          <span class="progress-fill" id="progressFill"></span>
        </div>
      </div>
    </section>

    <aside class="panel code-card" aria-label="Java 代码">
      <div class="editor-bar">
        <div class="file-info">
          <span class="file-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" focusable="false">
              <path d="M6.7 10.4h10.6l-.8 5.3a2.7 2.7 0 0 1-2.7 2.4h-3.6a2.7 2.7 0 0 1-2.7-2.4l-.8-5.3Z" fill="currentColor"/>
              <path d="M17.3 11.6h.9a2.35 2.35 0 0 1 0 4.7h-1.3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
              <path d="M5 20.4h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
              <path d="M9.9 8.6c-1.2-1.4.8-2.2-.1-3.6-.6-1 0-1.9.8-2.4M14 8.6c-1.2-1.4.8-2.2-.1-3.6-.6-1 0-1.9.8-2.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
          </span>
          <span class="file-name">Solution.java</span>
          <span class="file-method" id="fileMethod">${escapeHtml(first.file)}</span>
        </div>
        <span class="lang-badge">Java</span>
      </div>
      <div class="code-body" id="codeBody">
        <div class="code-lines" id="codeLines">${initialCode}</div>
      </div>
      <div class="code-meta">
        <div class="meta-chips">
          <span class="meta-chip">时间 <b id="metaTime">${escapeHtml(first.time)}</b></span>
          <span class="meta-chip">空间 <b id="metaSpace">${escapeHtml(first.space)}</b></span>
        </div>
        <div class="meta-idea" id="metaIdea">${escapeHtml(first.idea)}</div>
      </div>
    </aside>
  </main>
</div>

<script id="problemData" type="application/json">${serialized}</script>
<script src="../assets/player.js"></script>
<script src="../assets/transitions.js"></script>
</body>
</html>
`;
}

export function problemOutputPath(problem) {
  return 'problems/' + problem.id + '-' + problem.slug + '.html';
}

export { totalStepsForProblem };

function totalStepsForProblem(problem) {
  return problem.solutions.reduce(function (sum, solution) {
    var cases = Array.isArray(solution.cases) && solution.cases.length ? solution.cases : [solution];
    return sum + cases.reduce(function (count, item) {
      return count + (Array.isArray(item.states) ? item.states.length : 0);
    }, 0);
  }, 0);
}
