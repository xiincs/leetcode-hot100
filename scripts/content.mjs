import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateProblem, ValidationError } from '../src/lib/validate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'src/content');

export async function loadContentProblems() {
  const entries = await fs.readdir(CONTENT_DIR, { withFileTypes: true });
  const files = entries
    .filter(entry => entry.isFile() && entry.name.endsWith('.mjs') && !entry.name.startsWith('_'))
    .map(entry => entry.name)
    .sort();

  const problems = [];
  const errors = [];
  const seen = new Map();

  for (const file of files) {
    const fullPath = path.join(CONTENT_DIR, file);
    let mod;
    try {
      mod = await import(pathToFileURL(fullPath).href + '?v=' + Date.now());
    } catch (err) {
      errors.push('[' + file + '] 加载失败：' + (err && err.message ? err.message : String(err)));
      continue;
    }

    let problem;
    try {
      problem = await mod.default;
    } catch (err) {
      errors.push('[' + file + '] 默认导出求值失败：' + (err && err.message ? err.message : String(err)));
      continue;
    }

    try {
      validateProblem(problem, { file });
    } catch (err) {
      if (err instanceof ValidationError) errors.push(...err.problems);
      else errors.push('[' + file + '] ' + (err && err.message ? err.message : String(err)));
      continue;
    }

    if (seen.has(problem.id)) {
      errors.push('[' + file + '] id ' + problem.id + ' 已由 ' + seen.get(problem.id) + ' 使用');
      continue;
    }
    seen.set(problem.id, file);

    problems.push(problem);
  }

  const slugMap = new Map();
  problems.forEach(problem => {
    if (slugMap.has(problem.slug)) {
      errors.push('[content] slug 重复：' + problem.slug + '（题目 ' + problem.id + ' 与题目 ' + slugMap.get(problem.slug) + '）');
    } else {
      slugMap.set(problem.slug, problem.id);
    }
  });

  if (errors.length) throw new ValidationError(errors);

  problems.sort((a, b) => a.id - b.id);
  return problems;
}
