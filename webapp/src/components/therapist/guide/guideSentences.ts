// Деление текста листа справочника на абзацы не длиннее потолка (frontend-visual.md, «Текст для чтения»).

/** Потолок абзаца без меток книг; тот же держит guideReadableText.test.tsx. */
export const PARAGRAPH_MAX = 300;

const ABBR = new Set(['гл', 'см', 'напр', 'стр', 'рис', 'табл', 'прил', 'ср', 'им', 'тыс', 'дж', 'проф', 'разд', 'упр']);

/** Точка не кончает фразу: номер пункта в начале («1. Текст»), инициал или «т. е.» (одна буква), сокращение. */
export function notSentenceEnd(before: string): boolean {
  if (/^\s*\d+$/.test(before)) return true;
  const word = before.match(/[A-Za-zА-Яа-яЁё-]+$/)?.[0] ?? '';
  return word.length === 1 || ABBR.has(word.toLowerCase());
}

/** Та же строка, где всё в скобках заменено «_»: границы ищутся только вне скобок, индексы совпадают с исходной. */
function outsideBrackets(text: string): string {
  let depth = 0;
  return [...text].map((ch) => {
    if (ch === '[' || ch === '(') { depth++; return '_'; }
    if ((ch === ']' || ch === ')') && depth > 0) { depth--; return '_'; }
    return depth > 0 ? '_' : ch;
  }).join('');
}

/** Куски текста, разрезанные по индексам; пустые отброшены. */
function cutAt(text: string, cuts: number[]): string[] {
  const out: string[] = [];
  let from = 0;
  for (const cut of cuts) { out.push(text.slice(from, cut).trim()); from = cut; }
  out.push(text.slice(from).trim());
  return out.filter(Boolean);
}

/** Фразы: точка, «!», «?» или «…» вне скобок перед заглавной, кавычкой, скобкой или номером шага «1)»; метки книг уже подняты. */
export function splitSentences(text: string): string[] {
  const flat = outsideBrackets(text);
  const cuts: number[] = [];
  let from = 0;
  for (const m of flat.matchAll(/[.!?…](?=\s+(?:[«"A-ZА-ЯЁ_]|\d+\)))/g)) {
    if (m[0] === '.' && notSentenceEnd(text.slice(from, m.index))) continue;
    cuts.push(m.index + 1);
    from = m.index + 1;
  }
  return cutAt(text, cuts);
}

/** Фраза длиннее потолка делится по «;» и «:» вне скобок и перед «→»; кусок всё ещё длиннее — по запятой вне скобок. */
function splitClauses(sentence: string, max: number): string[] {
  if (sentence.length <= max) return [sentence];
  const cutBy = (text: string, re: RegExp) => cutAt(text, [...outsideBrackets(text).matchAll(re)].map((m) => m.index + m[0].length).filter((c) => c > 0 && c < text.length));
  return cutBy(sentence, /[;:](?= )|(?=→)/g).flatMap((p) => (p.length > max ? cutBy(p, /,(?= )/g) : [p]));
}

/** Абзацы не длиннее потолка. Перевод строки в тексте — граница автора (абзац или пункт «— …»), через неё куски не клеятся. */
export function splitParagraphs(text: string, max = PARAGRAPH_MAX): string[] {
  return text.split(/\n+/).flatMap((block) => splitBlock(block, max));
}

/** Фразы (длинную — по частям) собираются подряд, пока влезают; вводная с «:» клеится к неделимому длинному куску; неделимая фраза остаётся целой. */
function splitBlock(text: string, max: number): string[] {
  const paras: string[] = [];
  for (const piece of splitSentences(text).flatMap((s) => splitClauses(s, max))) {
    const last = paras[paras.length - 1];
    if (last !== undefined && ((last.endsWith(':') && piece.length > max) || last.length + 1 + piece.length <= max)) paras[paras.length - 1] = `${last} ${piece}`;
    else paras.push(piece);
  }
  return paras;
}
