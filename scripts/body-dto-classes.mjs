// Реестр классов для check-body-dto.mjs: какой класс ValidationPipe действительно проверит.
// Проверяет = у КАЖДОГО поля есть декоратор class-validator (иначе whitelist молча срезает поле),
// база (extends / PartialType и т.п.) тоже проверяется, у @ValidateNested есть @Type на DTO.
import { dirname, join, normalize } from 'path';
import { matchBracket, parseClasses } from './dto-fields.mjs';

const MAPPED = new Set(['PartialType', 'PickType', 'OmitType', 'IntersectionType']);
const MAPPED_FROM = /^@nestjs\/(mapped-types|swagger)$/;

/** Импорты файла: локальное имя → { from, name, typeOnly }. */
export function parseImports(text) {
  const out = new Map();
  const re = /\bimport\s+(type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g;
  for (const [, typeKw, list, from] of text.matchAll(re)) {
    for (const item of list.split(',')) {
      const m = /^\s*(type\s+)?([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(item);
      if (m) out.set(m[3] ?? m[2], { from, name: m[2], typeOnly: Boolean(typeKw || m[1]) });
    }
  }
  return out;
}

/** Имена class-validator в файле: импорты (с алиасами). */
const validatorNames = (imports) =>
  [...imports].filter(([, i]) => i.from === 'class-validator').map(([local]) => local);

/**
 * Свои декораторы-обёртки верхнего уровня: `applyDecorators(IsInt(), …)`,
 * ручное `IsInt()(target, key)` или `registerDecorator(…)`.
 */
function wrappersOf(text, imports) {
  const names = validatorNames(imports).join('|') || '(?!)';
  const uses = new RegExp(
    `\\bregisterDecorator\\s*\\(|(?<![\\w$.])(?:${names})\\s*\\((?:[^()]|\\([^()]*\\))*\\)\\s*\\(`,
  );
  const heads = [...text.matchAll(/^(?:export\s+)?(?:const|function|class)\s+([\w$]+)/gm)];
  return heads
    .filter((head, i) => {
      if (head[0].includes('class ')) return false;
      const body = text.slice(head.index, heads[i + 1]?.index);
      const composed = [...body.matchAll(/\bapplyDecorators\s*(?=\()/g)].some((m) => {
        const open = m.index + m[0].length;
        const args = body.slice(open + 1, matchBracket(body, open));
        return new RegExp(`(?<![\\w$.])(?:${names})\\s*\\(`).test(args);
      });
      return composed || uses.test(body);
    })
    .map((head) => head[1]);
}

/** `files`: Map<relPath, текст без комментариев>. Возвращает isValidated(имя, файл). */
export function classRegistry(files) {
  const byFile = new Map();
  const imports = new Map();
  const wrappers = new Set();
  for (const [file, text] of files) {
    imports.set(file, parseImports(text));
    for (const name of wrappersOf(text, imports.get(file))) wrappers.add(name);
    byFile.set(file, new Map(parseClasses(text).map((c) => [c.name, { ...c, file }])));
  }

  function lookup(name, file) {
    const local = byFile.get(file)?.get(name);
    if (local) return [local];
    const imp = imports.get(file)?.get(name);
    const spec = imp?.from;
    if (spec?.startsWith('.') || spec?.startsWith('src/')) {
      const base = spec.startsWith('.') ? normalize(join(dirname(file), spec)) : spec;
      for (const path of [`${base}.ts`, `${base}/index.ts`]) {
        const hit = byFile.get(path)?.get(imp.name);
        if (hit) return [hit];
      }
    }
    // Путь не разрешился (реэкспорт, алиас): все одноимённые классы обязаны проходить.
    return [...byFile.values()].flatMap((m) => m.get(imp?.name ?? name) ?? []);
  }

  const memo = new Map();
  function isValidated(name, file) {
    const found = lookup(name, file);
    return found.length > 0 && found.every(classOk);
  }

  function classOk(cls) {
    const id = `${cls.file}#${cls.name}`;
    if (!memo.has(id)) {
      memo.set(id, true); // цикл (вложенный тип сам в себя) не роняет
      memo.set(id, judge(cls));
    }
    return memo.get(id);
  }

  function judge(cls) {
    const fileImports = imports.get(cls.file);
    const own = validatorNames(fileImports);
    const isValidator = (dec) =>
      own.includes(dec) ||
      wrappers.has(fileImports.get(dec)?.name ?? dec) ||
      (/import\s+\*\s+as\s+\w+\s+from\s+['"]class-validator['"]/.test(files.get(cls.file)) &&
        /^(Is|Validate|Allow|Matches|Min|Max|Length|Array|Equals|Contains)/.test(dec));
    const fields = cls.members.filter((m) => m.name);
    for (const { decorators } of fields) {
      if (!decorators.some((d) => isValidator(d.name))) return false;
      if (decorators.some((d) => d.name === 'ValidateNested')) {
        const type = decorators.find((d) => d.name === 'Type');
        const nested = /^\s*\(\s*\)\s*=>\s*([\w$]+)\s*$/.exec(type?.args ?? '');
        // `@Type(() => Object, { discriminator })` — подтипы перечислены в аргументах.
        const subtypes = [...(type?.args ?? '').matchAll(/\bvalue\s*:\s*([\w$]+)/g)];
        const targets = nested ? [nested[1]] : subtypes.map((s) => s[1]);
        if (!targets.length || !targets.every((t) => isValidated(t, cls.file))) return false;
      }
    }
    const heritage = cls.heritage.split(/\bimplements\b/)[0];
    const ext = /\bextends\s+([\s\S]+)$/.exec(heritage);
    if (!ext) return fields.length > 0;
    return baseOk(ext[1].trim(), cls.file);
  }

  function baseOk(expr, file) {
    const call = /^([\w$]+)\s*\(([\s\S]*)\)$/.exec(expr);
    if (!call) {
      const plain = /^([\w$]+)(?:\s*<[\s\S]*>)?$/.exec(expr);
      return Boolean(plain) && isValidated(plain[1], file);
    }
    const imp = imports.get(file)?.get(call[1]);
    if (!imp || !MAPPED.has(imp.name) || !MAPPED_FROM.test(imp.from)) return false;
    // Списки ключей (`['a']`) и `as const` — не классы; остальные аргументы — базы.
    const args = call[2].replace(/\[[^\]]*\](\s*as\s+const)?/g, '');
    const bases = args.split(',').map((a) => a.trim()).filter(Boolean);
    const used = imp.name === 'IntersectionType' ? bases : bases.slice(0, 1);
    return used.length > 0 && used.every((b) => baseOk(b, file));
  }

  return { isValidated, imports };
}
