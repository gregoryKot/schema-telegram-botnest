// Связывание модулей для check-dead-exports.mjs: обход дерева, резолв путей и
// алиасов, проход по реэкспортам до места объявления.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { parseModule } from './dead-exports-rules.mjs';

// Где объявления проверяются; потребители ищутся по всему репозиторию.
const TREES = ['src/', 'webapp/src/', 'shared/src/'];
const CODE = /\.([cm]?[jt]sx?)$/;
const EXTS = ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.mjs', '.cjs'];
// Сборки и статика: пропускаются только вне TREES, внутри это обычные каталоги.
const OUTPUT_DIRS = new Set(['dist', 'build', 'coverage', 'public', 'reports']);
const TSCONFIGS = ['tsconfig.json', 'webapp/tsconfig.app.json', 'shared/tsconfig.json'];

export const isTest = (rel) =>
  /^(test|e2e-browser)\//.test(rel) ||
  /(^|\/)(test-support|__tests__|__mocks__)\//.test(rel) ||
  /\.(spec|test|e2e-spec)\.[cm]?[jt]sx?$/.test(rel) ||
  /\.(test-helpers|spec-helper|fixture)\./.test(rel) ||
  /Mock\.tsx?$/.test(rel);

function listFiles(root, dir = root, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = join(dir, entry.name);
    const inTree = TREES.some((t) => relative(root, full).startsWith(t));
    if (entry.isDirectory() && !inTree && OUTPUT_DIRS.has(entry.name)) continue;
    if (entry.isDirectory()) listFiles(root, full, out);
    else if (entry.isFile() && CODE.test(entry.name)) out.push(full);
  }
  return out;
}

const isFile = (p) => existsSync(p) && statSync(p).isFile();

function probe(base) {
  if (CODE.test(base) && isFile(base)) return base;
  // nodenext: `./x.js` в исходнике означает `./x.ts`.
  const bare = base.replace(/\.[cm]?jsx?$/, '');
  for (const b of [bare, join(base, 'index')])
    for (const ext of EXTS) if (isFile(b + ext)) return b + ext;
  return null;
}

function aliasRules(root) {
  return TSCONFIGS.filter((f) => isFile(join(root, f))).map((f) => {
    const dir = dirname(join(root, f));
    const { config } = ts.parseConfigFileTextToJson(f, readFileSync(join(root, f), 'utf8'));
    const opts = config?.compilerOptions ?? {};
    const base = resolve(dir, opts.baseUrl ?? '.');
    return { dir, base, hasBaseUrl: !!opts.baseUrl, paths: Object.entries(opts.paths ?? {}) };
  });
}

function resolveSpec(rules, from, spec) {
  const clean = spec.replace(/[?#].*$/, '');
  if (clean.startsWith('.')) return probe(resolve(dirname(from), clean));
  for (const { dir, base, hasBaseUrl, paths } of rules) {
    if (!from.startsWith(dir + '/')) continue;
    for (const [pattern, targets] of paths) {
      const [head, tail] = pattern.split('*');
      const star = tail !== undefined;
      if (star ? !(clean.startsWith(head) && clean.endsWith(tail)) : clean !== pattern) continue;
      const mid = star ? clean.slice(head.length, clean.length - tail.length) : '';
      for (const t of targets) {
        const hit = probe(resolve(base, t.replace('*', mid)));
        if (hit) return hit;
      }
    }
    if (hasBaseUrl && probe(resolve(base, clean))) return probe(resolve(base, clean));
  }
  return null; // внешний пакет
}

/** Map «файл#имя» → 'unused' | 'test-only' по всем мёртвым экспортам. */
export function findDeadExports(root) {
  const modules = new Map(
    listFiles(root).map((f) => [f, parseModule(f, readFileSync(f, 'utf8'))]),
  );
  const rules = aliasRules(root);

  // Символы-источники, стоящие за экспортом `name` модуля (name '*' — все).
  function origins(file, name, seen = new Set()) {
    const mod = modules.get(file);
    const key = `${file}#${name}`;
    if (!mod || seen.has(key)) return [];
    seen.add(key);
    const follow = (spec, n) => {
      const target = resolveSpec(rules, file, spec);
      return target ? origins(target, n, seen) : [];
    };
    if (name === '*') {
      return [
        ...[...mod.declared.values()].map((local) => `${file}#${local}`),
        ...[...mod.forwards.values()].flatMap((f) => follow(f.spec, f.name)),
        ...mod.stars.flatMap((spec) => follow(spec, '*')),
      ];
    }
    if (mod.declared.has(name)) return [`${file}#${mod.declared.get(name)}`];
    const fwd = mod.forwards.get(name);
    if (fwd) return follow(fwd.spec, fwd.name);
    return name === 'default' ? [] : mod.stars.flatMap((spec) => follow(spec, name));
  }

  const usedByProd = new Set();
  const usedByTest = new Set();
  for (const [file, mod] of modules) {
    const sink = isTest(relative(root, file)) ? usedByTest : usedByProd;
    for (const { spec, name } of mod.uses) {
      const target = resolveSpec(rules, file, spec);
      if (target) for (const id of origins(target, name)) sink.add(id);
    }
  }

  const dead = new Map();
  for (const [file, mod] of modules) {
    const rel = relative(root, file);
    if (!TREES.some((t) => rel.startsWith(t)) || isTest(rel) || rel.endsWith('.d.ts')) continue;
    for (const local of new Set(mod.declared.values())) {
      const id = `${file}#${local}`;
      if (usedByProd.has(id) || mod.internal.has(local)) continue;
      dead.set(`${rel}#${local}`, usedByTest.has(id) ? 'test-only' : 'unused');
    }
  }
  return dead;
}
