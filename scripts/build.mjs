import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderProblemPage, problemOutputPath, totalStepsForProblem } from '../src/templates/problem.mjs';
import { renderIndexPage } from '../src/templates/index.mjs';
import { loadContentProblems } from './content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(DIST, 'assets');
const TOTAL_HOT100 = 100;

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function copyFile(source, target) {
  await ensureDir(path.dirname(target));
  await fs.copyFile(source, target);
}

async function build() {
  const started = Date.now();
  const problems = await loadContentProblems();

  // Validate file names and uniqueness before touching the output directory.
  const idSet = new Set();
  const slugSet = new Set();
  for (const problem of problems) {
    if (idSet.has(problem.id)) throw new Error('重复的题目 ID：' + problem.id);
    if (slugSet.has(problem.slug)) throw new Error('重复的 slug：' + problem.slug);
    idSet.add(problem.id);
    slugSet.add(problem.slug);
  }

  await fs.rm(DIST, { recursive: true, force: true });
  await ensureDir(ASSETS);
  await ensureDir(path.join(DIST, 'problems'));

  // Shared assets.
  await fs.cp(path.join(ROOT, 'public'), ASSETS, { recursive: true });
  await copyFile(path.join(ROOT, 'src/styles/problem.css'), path.join(ASSETS, 'problem.css'));
  await copyFile(path.join(ROOT, 'src/styles/index.css'), path.join(ASSETS, 'index.css'));
  await copyFile(path.join(ROOT, 'src/runtime/player.js'), path.join(ASSETS, 'player.js'));
  await copyFile(path.join(ROOT, 'src/runtime/transitions.js'), path.join(ASSETS, 'transitions.js'));

  const indexProblems = [];
  for (const problem of problems) {
    const html = renderProblemPage(problem);
    const relativePath = problemOutputPath(problem);
    const target = path.join(DIST, relativePath);
    await ensureDir(path.dirname(target));
    await fs.writeFile(target, html, 'utf8');

    indexProblems.push({
      id: problem.id,
      title: problem.title,
      englishTitle: problem.englishTitle || '',
      difficulty: problem.difficulty,
      tags: problem.tags || [],
      href: relativePath.split(path.sep).join('/'),
      solutionCount: problem.solutions.length,
      stepCount: totalStepsForProblem(problem)
    });
  }

  const indexHtml = renderIndexPage(indexProblems, { total: TOTAL_HOT100 });
  await fs.writeFile(path.join(DIST, 'index.html'), indexHtml, 'utf8');

  const solutionCount = indexProblems.reduce((sum, p) => sum + p.solutionCount, 0);
  const stepCount = indexProblems.reduce((sum, p) => sum + p.stepCount, 0);
  const elapsed = ((Date.now() - started) / 1000).toFixed(2);

  console.log('');
  console.log('  LeetCode Hot 100 build');
  console.log('  ─────────────────────────────────────');
  console.log('  Problems   ' + problems.length + ' / ' + TOTAL_HOT100);
  console.log('  Solutions  ' + solutionCount);
  console.log('  Steps      ' + stepCount);
  console.log('  Time       ' + elapsed + 's');
  console.log('  Output     ' + path.relative(process.cwd(), DIST) || 'dist');
  console.log('');
  console.log('  Open  ' + path.join(DIST, 'index.html'));
  console.log('');
}

build().catch(err => {
  console.error('');
  console.error('构建失败');
  console.error(err && err.stack ? err.stack : err);
  console.error('');
  process.exitCode = 1;
});
