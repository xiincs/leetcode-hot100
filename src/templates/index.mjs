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

function renderProblemCard(problem) {
  var tags = (problem.tags || []).map(function (tag) {
    return '<span class="tag">' + escapeHtml(tag) + '</span>';
  }).join('');
  return `<a class="problem-card" href="${escapeHtml(problem.href)}">
    <div class="card-top">
      <span class="card-num">${escapeHtml(problem.id)}</span>
      <span class="difficulty ${difficultyClass(problem.difficulty)}">${escapeHtml(problem.difficulty)}</span>
    </div>
    <h3>${escapeHtml(problem.title)}</h3>
    <p class="card-en">${escapeHtml(problem.englishTitle || '')}</p>
    <div class="card-tags">${tags}</div>
    <div class="card-foot">
      <span>${problem.solutionCount} 种解法</span>
      <span class="sep-line" aria-hidden="true"></span>
      <span>${problem.stepCount} 步动画</span>
      <span class="card-arrow" aria-hidden="true">→</span>
    </div>
  </a>`;
}

export function renderIndexPage(problems, options) {
  var target = options && options.total ? options.total : 100;
  var completed = problems.length;
  var solutionCount = problems.reduce(function (sum, p) { return sum + p.solutionCount; }, 0);
  var stepCount = problems.reduce(function (sum, p) { return sum + p.stepCount; }, 0);
  var featured = problems.find(function (p) { return p.id === 206; }) || problems[0];
  var progress = Math.max(completed ? 1 : 0, Math.min(100, Math.round((completed / target) * 100)));
  var progressLabel = String(completed).padStart(2, '0') + ' / ' + target;
  var cards = problems.map(renderProblemCard).join('');
  var cta = featured
    ? `<a class="primary-link" href="${escapeHtml(featured.href)}">开始 ${escapeHtml(featured.id)}. ${escapeHtml(featured.title)} <span aria-hidden="true">→</span></a>`
    : '<a class="primary-link" href="#library">查看题目列表 <span aria-hidden="true">→</span></a>';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>LeetCode Hot 100 | 交互动画题解</title>
<meta name="description" content="LeetCode Hot 100 交互动画题解：左侧分步动画，右侧完整 Java 代码，一屏阅读。" />
<meta name="theme-color" content="#f5f7fb" />
<style>html{background:#f5f7fb;}</style>
<link rel="icon" type="image/svg+xml" href="assets/favicons/favicon-terminal.svg" />
<link rel="stylesheet" href="assets/index.css" />
</head>
<body>
<div class="site-shell">
  <header class="site-head">
    <a class="site-brand" href="index.html">
      <span class="brand-mark">
        <img src="assets/leetcode-logo.png" alt="LeetCode" />
      </span>
      <span class="brand-copy">
        <b>LeetCode Hot 100</b>
        <small>交互动画题解</small>
      </span>
    </a>
    <span class="build-badge">持续更新中</span>
  </header>

  <main>
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">LEETCODE HOT 100 / INTERACTIVE NOTES</p>
        <h1>把每一道题，<br /><span>画成一张会动的图。</span></h1>
        <p class="lede">左侧分步动画，右侧完整 Java 代码。跟着指针、栈和递归一层层看清算法的走法。</p>
        <div class="hero-stats">
          <div class="stat">
            <b>${progressLabel}</b>
            <span>Hot 100 进度</span>
          </div>
          <div class="stat">
            <b>${solutionCount}</b>
            <span>已收录解法</span>
          </div>
          <div class="stat">
            <b>${stepCount}</b>
            <span>动画步骤</span>
          </div>
        </div>
        ${cta}
      </div>

      <div class="hero-visual" aria-hidden="true">
        <div class="preview-card">
          <div class="preview-head">
            <span class="preview-kicker">LINKED LIST / 206</span>
            <span class="preview-badge">双指针</span>
          </div>
          <div class="preview-chain">
            <span class="preview-node is-current">1</span>
            <span class="preview-arrow">→</span>
            <span class="preview-node">2</span>
            <span class="preview-arrow">→</span>
            <span class="preview-node">3</span>
            <span class="preview-arrow">→</span>
            <span class="preview-node">4</span>
            <span class="preview-arrow">→</span>
            <span class="preview-node is-head">5</span>
          </div>
          <div class="preview-pointers">
            <span class="preview-pill curr">curr = 1</span>
            <span class="preview-pill next">next = 2</span>
          </div>
          <div class="preview-foot">
            <span>左侧动画</span>
            <span class="sep-line" aria-hidden="true"></span>
            <span>右侧 Java</span>
            <span class="preview-state">分步演示</span>
          </div>
        </div>
      </div>
    </section>

    <section class="library" id="library">
      <div class="section-head">
        <div>
          <p class="section-kicker">LIBRARY</p>
          <h2>题目列表</h2>
        </div>
        <span class="section-count">${progressLabel}</span>
      </div>
      <div class="progress-track" aria-hidden="true">
        <span style="width:${progress}%"></span>
      </div>

      <div class="problem-grid">
        ${cards}
        <div class="more-card">
          <span class="more-kicker">NEXT</span>
          <h3>更多题解，陆续上线</h3>
          <p>下一批继续补齐 Hot 100 的高频题型，保持同样的一屏动画与代码对照。</p>
          <div class="more-tags">
            <span>哈希</span><span>双指针</span><span>二叉树</span><span>网格</span>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-foot">
    <span class="copyright">© 2026 MingxinLv Dev</span>
    <span class="foot-right">LeetCode Hot 100</span>
  </footer>
</div>
<script src="assets/transitions.js"></script>
</body>
</html>
`;
}
