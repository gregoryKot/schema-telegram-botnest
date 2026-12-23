// Где контроллер достаёт тело запроса: @Body(), @RawBody(), @Req() + .body. Вход — текст без комментариев.
import { matchBracket } from './dto-fields.mjs';

/** Имена декоратора из @nestjs/common с учётом `import { Body as B }`. */
function namesOf(imports, ...originals) {
  const out = new Set(originals);
  for (const [local, i] of imports) if (originals.includes(i.name)) out.add(local);
  return [...out].join('|');
}

/** Позиция за пробелами, модификаторами и соседними декораторами параметра. */
function skipNoise(text, i) {
  for (;;) {
    const m = /^(\s+|(?:public|private|protected|readonly)\b|@[\w.$]+)/.exec(text.slice(i));
    if (!m) return i;
    i += m[0].length;
    if (m[0].startsWith('@') && text[i] === '(') i = matchBracket(text, i) + 1;
  }
}

/** Тип до `,`/`)`/`=` вне любых скобок. */
function readType(text, i) {
  let depth = 0;
  let end = i;
  for (; end < text.length; end++) {
    const c = text[end];
    if (c === '=' && text[end + 1] === '>') end++;
    else if ('<({['.includes(c)) depth++;
    else if (depth === 0 && ',)='.includes(c)) break;
    else if ('>)}]'.includes(c)) depth--;
  }
  return text.slice(i, end).replace(/\s+/g, ' ').trim();
}

/** Каждое применение декоратора: { args, pattern, name, type, index, end }. */
function params(text, names) {
  const out = [];
  for (const m of text.matchAll(new RegExp(`@(?:[\\w$]+\\.)?(?:${names})\\s*\\(`, 'g'))) {
    const open = m.index + m[0].length - 1;
    const close = matchBracket(text, open);
    if (close < 0) continue;
    let i = skipNoise(text, close + 1);
    let pattern = '';
    let name = '';
    if (text[i] === '{' || text[i] === '[') {
      const end = matchBracket(text, i);
      pattern = text.slice(i, end + 1);
      i = end + 1;
    } else {
      name = /^[\w$]*/.exec(text.slice(i))[0];
      i += name.length;
    }
    const colon = /^\s*[?!]?\s*:\s*/.exec(text.slice(i));
    const type = colon ? readType(text, i + colon[0].length) : '';
    out.push({ args: text.slice(open + 1, close).trim(), pattern, name, type, index: m.index, end: i });
  }
  return out;
}

const ROUTE_RE = /@(Get|Post|Put|Patch|Delete|All|Options|Head)\s*\(/g;

/** Метод-обработчик: от параметра до следующего маршрута. */
function methodScope(text, from) {
  ROUTE_RE.lastIndex = from;
  return text.slice(from, ROUTE_RE.exec(text)?.index ?? text.length);
}

function readsBody(scope, name) {
  const ref = `(?<![\\w$.])${name.replace(/\$/g, '\\$')}`;
  // `req.body`, `req?.body`, `req!['body']`, `(req as X).body`.
  const access = `(?:\\s+(?:as|satisfies)\\b[^;()]*\\))?\\s*[!)]*\\s*(?:\\?\\.|\\.)?\\s*`;
  const member = `(?:(?<=[.\\s)!])(?:body|rawBody)\\b|\\[\\s*['"\`](?:body|rawBody)['"\`])`;
  const direct = new RegExp(`${ref}(?![\\w$])${access}${member}`);
  // `const { body } = req`, `const { body: x, user } = req`.
  const destructured = new RegExp(`\\{[^{}]*\\b(?:body|rawBody)\\b[^{}]*\\}\\s*=\\s*\\(?\\s*${ref}(?![\\w$.\\[])`);
  return direct.test(scope) || destructured.test(scope);
}

/**
 * Находки одного файла: [{ label, what, index, ok }]. `validated(type)` — класс
 * проверяется ValidationPipe; `imports` — импорты файла (parseImports).
 */
export function bodyUses(text, imports, validated) {
  const out = [];
  for (const p of params(text, namesOf(imports, 'Body'))) {
    const type = p.type || 'без типа';
    const keyed = /^['"`]/.test(p.args);
    // `import type` стирает метакласс: ValidationPipe видит Object.
    const ok = !keyed && /^[\w$]+$/.test(p.type) && !imports.get(p.type)?.typeOnly && validated(p.type);
    const label = keyed ? `@Body(${p.args.split(',')[0].trim()})` : type;
    out.push({ label, what: keyed ? `${label} ${p.name}: ${type}` : `@Body() ...: ${type}`, index: p.index, ok });
  }
  for (const p of params(text, namesOf(imports, 'RawBody'))) {
    out.push({ label: '@RawBody()', what: '@RawBody()', index: p.index, ok: false });
  }
  for (const p of params(text, namesOf(imports, 'Req', 'Request'))) {
    const hit = p.pattern ? /\b(body|rawBody)\b/.test(p.pattern) : p.name && readsBody(methodScope(text, p.end), p.name);
    if (hit) out.push({ label: '@Req().body', what: '@Req() → .body мимо ValidationPipe', index: p.index, ok: false });
  }
  return out;
}
