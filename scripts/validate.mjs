import { loadContentProblems } from './content.mjs';

try {
  const problems = await loadContentProblems();
  const solutions = problems.reduce((sum, p) => sum + p.solutions.length, 0);
  console.log('校验通过：' + problems.length + ' 道题 / ' + solutions + ' 个解法');
} catch (err) {
  console.error(err && err.message ? err.message : err);
  process.exitCode = 1;
}
