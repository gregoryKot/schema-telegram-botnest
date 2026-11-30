// Груз пассажира поезда: авторы вливают main в PR, который уже едет, и голова
// меняется, хотя вклад PR прежний. Голова «та же», если её дерево равно
// «записанная голова ⊕ влитый main» (сводим сами, драйверами main); отличаться
// вправе только бейслайны, которые поезд пересчитывает сам. Любая иная правка
// (коммит, ручная развязка конфликта, чужая ветка) — пассажир изменился.
import { fetchRefs, git, lines, remote, workTree } from './merge-queue-git.mjs';
import { RECOMPUTED } from './merge-train-plan.mjs';

/** Дерево `to` несёт тот же груз, что `from`: поверх — только вливания main. */
export function sameCargo({ repoDir, scriptsDir, branch, from, to }) {
  let wt;
  try {
    fetchRefs(repoDir, 'main', branch);
    if (git(repoDir, 'rev-parse', remote(branch)) !== to) return false;
    git(repoDir, 'merge-base', '--is-ancestor', from, to);
    // main линейный (squash): база с main — последняя влитая в ветку точка main.
    const merged = git(repoDir, 'merge-base', to, remote('main'));
    wt = workTree(repoDir, scriptsDir, from);
    wt.merge(merged, 'Поезд: сверка груза');
    const differs = lines(git(wt.tree, 'diff', '--name-only', 'HEAD', to));
    return differs.every((f) => RECOMPUTED.includes(f));
  } catch {
    // Не предок, конфликт, нет ветки — не доказано: пассажир считается изменившимся.
    return false;
  } finally {
    wt?.drop();
  }
}

/** `same(car, pr)` для движка: без клона ничего не доказать; ответ на пару голов запоминается. */
export function cargoCheck({ repoDir, scriptsDir }) {
  const seen = new Map();
  return (car, pr) => {
    const key = `${car.sha} ${pr.sha}`;
    if (!seen.has(key)) {
      seen.set(key, !!repoDir && sameCargo({ repoDir, scriptsDir, branch: pr.branch, from: car.sha, to: pr.sha }));
      if (seen.get(key)) console.log(`#${car.number}: в ветку влит main, груз прежний — едет дальше`);
    }
    return seen.get(key);
  };
}
