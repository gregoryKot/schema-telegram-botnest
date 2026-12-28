#!/usr/bin/env node
// Собирает docs/STYLE.md из shared/src/theme/style-book.json и CSS. `--check` — сверить без записи.
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join, resolve as resolvePath } from 'path';
import { fileURLToPath } from 'url';
import {
  SIGN_CSS,
  readTokens,
  resolve,
  tokenProblems,
} from './style-book-values.mjs';
import { guidePalette } from './style-book-guide-colors.mjs';

const ROOT = join(import.meta.dirname, '..');
const BOOK = 'shared/src/theme/style-book.json';
const DOC = 'docs/STYLE.md';

const table = (head, rows) => [
  `| ${head.join(' | ')} |`,
  `|${head.map(() => '---').join('|')}|`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
];
const code = (s) => `\`${s}\``;
/** Латиница — кодом, русское описание — как есть. */
const asText = (s) => (/^[\x20-\x7e]+$/.test(s) ? code(s) : s);

export function font(value) {
  const m = value?.match(
    /^(\d+) ([\d.]+rem)\/[\d.]+ var\(--font-(serif|sans)\)$/,
  );
  return m
    ? `${m[1]} ${m[2]} ${m[3] === 'serif' ? 'Geologica' : 'Onest'}`
    : (value ?? '—');
}

function colorCells(t, names) {
  const show = (v) => (v === undefined ? '—' : v.length > 40 ? 'смесь' : v);
  const light = names.map((n) => show(resolve(t, n)));
  // Сравнение до show(): две разные «смеси» — не одно значение.
  const dark = names.map((n) => {
    const v = resolve(t, n, 'dark');
    return v === resolve(t, n) ? '—' : show(v);
  });
  const own = dark.some((v) => v !== '—');
  if (names.length > 3) return ['в CSS', own ? 'в CSS' : '—'];
  return [light.join(', '), own ? dark.join(', ') : '—'];
}

function signSize(css, name) {
  const re = new RegExp(
    `^\\s*\\.pp-art--${name} \\{ width: (\\d+)px; height: (\\d+)px`,
    'gm',
  );
  return (
    [...css.matchAll(re)].map((m) => `${m[1]}×${m[2]}`).join(', телефон ') ||
    '—'
  );
}

export function render(book, t, signCss, palette) {
  const v = (name) => resolve(t, name) ?? '—';
  const list = (items) => items.map((s) => `- ${s}`);
  const { frame } = book;
  return [
    '# Книга стиля',
    '',
    `Собирается командой \`node scripts/style-book-doc.mjs\` из \`${BOOK}\` и CSS. Руками не правится.`,
    '',
    '## 1. Правило',
    '',
    'Другого нет: шрифты, цвета, размеры и элементы берутся отсюда. Новое — сначала строка в Книге с причиной, исключение — строка в разделе 9. Визитка kotlarewski.gr вне Книги. Чего на экране не бывает: таблица запретов в `.claude/rules/frontend-visual.md`, раздел «Вид без признаков „нейрослопа“»; в текстах: `docs/VOICE.md`, раздел «Запрещено».',
    '',
    '## 2. Главный вид',
    '',
    ...list(book.rules),
    '',
    '## 3. Роли текста',
    '',
    'Пишется `font: var(--type-…)`. Семейства: ' +
      book.families.map((f) => `${code(f.token)} — ${f.use}`).join('; ') +
      '.',
    book.typeNote,
    '',
    ...table(
      ['Токен', 'Значение', 'Телефон', 'Где'],
      book.textRoles.map((r) => [
        code(r.token),
        font(t.light.get(r.token)),
        t.phone.has(r.token) ? font(t.phone.get(r.token)) : '—',
        r.exception ? `${r.use} (${r.exception})` : r.use,
      ]),
    ),
    '',
    '## 4. Цвета',
    '',
    '«—» в тёмной колонке: своего значения для тёмной темы нет.',
    '',
    ...table(
      ['Токен', 'Свет', 'Тьма', 'Где можно'],
      book.colors.map((c) => [
        c.tokens.map(code).join(', '),
        ...colorCells(t, c.tokens),
        c.status === 'ready' ? c.use : `${c.use} (${c.status})`,
      ]),
    ),
    '',
    `**Цвета «Справочника».** ${book.guideColors.note} Имя h · L · C: ${palette}.`,
    '',
    'Вычеркнуто → замена: ' +
      book.retiredColors
        .map((r) => `${asText(r.from)} → ${asText(r.to)}`)
        .join('; ') +
      '.',
    '',
    '## 5. Отступы, радиусы, тени',
    '',
    `**Отступы, px:** 0, ${book.spacing.tokens.map((n) => parseInt(v(n), 10)).join(', ')}. ${book.spacing.note}`,
    '',
    ...table(
      ['Радиус', 'px', 'Где'],
      book.radii.map((r) => [code(r.token), v(r.token), r.use]),
    ),
    '',
    book.radiiNote,
    '',
    '**Теней три:** ' +
      book.shadows.map((s) => `${code(s.token)} — ${s.use}`).join('; ') +
      '.',
    book.rings,
    '',
    '## 6. Ширины и переломы',
    '',
    ...table(
      ['Токен', 'Значение', 'Где'],
      book.widths.map((w) => [code(w.token), v(w.token), w.use]),
    ),
    '',
    book.widthsNote,
    '',
    `Каркас: боковое меню ${v(frame.side)} (свёрнутое ${frame.sideCollapsed}), верхняя панель ${frame.top}, нижний таб-бар h${parseInt(v(frame.tabbar), 10)}.`,
    'Переломы раскладки: ' +
      book.breakpoints.map((b) => `${b.edge} (${b.name})`).join(', ') +
      '.',
    '',
    '## 7. Элементы',
    '',
    `Состояния: ${book.states}`,
    '',
    ...table(
      ['Элемент', 'Когда брать', 'Так / не так', 'Сост.'],
      book.elements.map((e) => [
        `${e.name}: ${asText(e.as)}${e.status === 'завести' ? ' — **завести**' : ''}`,
        e.use,
        `${e.good} / ${e.bad}`,
        e.states,
      ]),
    ),
    '',
    ...['остаётся', 'убывает'].map(
      (fate) =>
        `**Прочие классы, ${fate}:** ` +
        book.classes
          .filter((c) => c.fate === fate)
          .map((c) => `${asText(c.name)} (${c.why})`)
          .join(', ') +
        '.',
    ),
    book.classesNote,
    '',
    '## 8. Знаки и картинки',
    '',
    `Списки знаков: ${book.signs.lists.map(code).join(', ')}; цвет — ${code(book.signs.color)}.`,
    'Размеры, px: ' +
      book.signSizes
        .map((s) => `${code(s.name)} ${signSize(signCss, s.name)} (${s.use})`)
        .join(', ') +
      '.',
    '',
    ...list(book.signs.rules),
    '',
    '## 9. Исключения',
    '',
    ...table(
      ['Код', 'Категория', 'Что', 'Почему', 'Где'],
      book.exceptions.map((e) => [
        e.code,
        e.category,
        e.what,
        e.why,
        e.places
          ?.map((p) => `${code(p.file)} ${code(p.selector)}`)
          .join('; ') ?? e.later,
      ]),
    ),
    '',
    '## 10. Гейты и как убавить долг',
    '',
    'Значения вне Книги (цвета, радиусы, тени, отступы, ширины, оттенки, ds-классы) краснит `scripts/check-style-book.mjs`; кроме него — `scripts/check-type-roles.mjs`, `scripts/check-radius-scale.mjs`, `scripts/check-scale-drift.mjs`,',
    '`scripts/check-color-drift.mjs`, `scripts/check-token-contract.mjs`, `scripts/check-tiny-fonts.mjs`, `scripts/check-own-button.mjs`, `scripts/check-tap-targets.mjs`. Остальное смотрит ревью.',
    'Долг только убывает: исправить файл, затем тот же гейт с `--update`, где у него есть счётчик.',
    '',
  ].join('\n');
}

export function build(root) {
  const book = JSON.parse(readFileSync(join(root, BOOK), 'utf8'));
  const tokens = readTokens(root);
  const signCss = readFileSync(join(root, SIGN_CSS), 'utf8');
  return {
    problems: tokenProblems(book, tokens),
    text: render(book, tokens, signCss, guidePalette(root, book)),
  };
}

function main() {
  const { problems, text } = build(ROOT);
  const path = join(ROOT, DOC);
  if (!process.argv.includes('--check')) writeFileSync(path, text);
  else if (!existsSync(path) || readFileSync(path, 'utf8') !== text)
    problems.push(`${DOC} разошёлся с Книгой: node scripts/style-book-doc.mjs`);
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`✓ Книга стиля: ${DOC} и токены сходятся`);
}

if (resolvePath(process.argv[1] ?? '') === fileURLToPath(import.meta.url))
  main();
