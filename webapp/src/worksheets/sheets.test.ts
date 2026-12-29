import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { EXERCISES } from '../../../shared/src/exercises/exerciseCatalog';
import { Pen } from './pdf/pen';
import { renderSheet } from './pdf/renderSheet';
import { buildSheet } from './sheets/buildSheet';
import type { SheetRequest } from './sheets/request';
import { blankSheetPath, sheetFromPath } from './sheetLinks';

const font = (f: string) => readFileSync(`public/fonts/pdf/${f}.ttf`).toString('base64');
const FONTS = { serif: font('geologica-600'), text: font('onest-400'), medium: font('onest-500'), bold: font('onest-700') };
const ty = (t: string) => t;
const vy = (_: string, v: string) => v;
/** Строки, которые легли на лист: рисование подменять не нужно, хватает записи вызовов. */
function drawn(r: SheetRequest): { text: string; y: number }[] {
  const out: { text: string; y: number }[] = [];
  const spy = vi.spyOn(Pen.prototype, 'text').mockImplementation((text, _x, y) => { out.push({ text, y }); });
  renderSheet(buildSheet(r, ty), FONTS);
  spy.mockRestore();
  return out;
}
const pages = (r: SheetRequest) => renderSheet(buildSheet(r, ty), FONTS).getNumberOfPages();

const BLANKS: SheetRequest[] = [
  { id: 'belief' }, { id: 'schema' }, { id: 'schema', schemaId: 'mistrust' }, { id: 'mode' }, { id: 'mode', modeId: 'vulnerable_child' },
  { id: 'letter' }, { id: 'safe' }, { id: 'wheel' }, { id: 'warm' }, { id: 'phrase' }, { id: 'flashcard' },
  { id: 'schema_diary' }, { id: 'mode_diary' }, { id: 'mode_week' }, { id: 'gratitude' }, { id: 'tracker_week' }, { id: 'own_task', text: 'Позвонить другу' },
];

describe('печатные листы', () => {
  it('у каждого упражнения библиотеки есть лист', () => {
    const ids = new Set(BLANKS.map((b) => b.id));
    expect(EXERCISES.filter((e) => !ids.has(e.id)).map((e) => e.id)).toEqual([]);
  });

  it.each(BLANKS.map((b) => [JSON.stringify(b), b] as const))('пустой бланк — одна страница: %s', (_, b) => {
    expect(pages(b)).toBe(1);
    expect(renderSheet(buildSheet(b, vy), FONTS).getNumberOfPages()).toBe(1);
  });

  it('длинный ответ переходит на следующие страницы, а не теряется', () => {
    const long = 'Очень хотелось всё удалить и лечь. '.repeat(260);
    expect(pages({ id: 'mode', modeId: 'vulnerable_child', answers: { healthyView: long } })).toBeGreaterThan(2);
    expect(pages({ id: 'letter', answers: { text: long } })).toBeGreaterThan(1);
    expect(pages({ id: 'belief', answers: { belief: 'а', forList: [long], againstList: [], reframe: '' } })).toBeGreaterThan(1);
  });

  it('вопрос без ответа, не влезший в остаток страницы, уходит на следующую, а не пропадает', () => {
    for (let n = 1; n < 30; n++) {
      const text = drawn({ id: 'belief', answers: { belief: 'а', forList: Array<string>(n).fill('довод'), againstList: [], reframe: '' } }).map((l) => l.text).join(' ');
      expect([n, text.includes('Как можно сформулировать')]).toEqual([n, true]);
    }
  });

  it('длинный довод в таблице начинается на первой странице и не теряет ни слова', () => {
    const words = Array.from({ length: 700 }, (_, i) => `д${i}`);
    const r: SheetRequest = { id: 'belief', answers: { belief: 'а', forList: ['довод'], againstList: [words.join(' '), 'второй'], reframe: 'итог' } };
    const lines = drawn(r).map((l) => l.text);
    expect(lines.join(' ').match(/д\d+/g)).toEqual(words);
    expect(lines.findIndex((l) => l.startsWith('д0 '))).toBeLessThan(lines.indexOf('продолжение'));
  });

  it('ответ одного кегля на всех листах', () => {
    const sizes = new Set<number>();
    const spy = vi.spyOn(Pen.prototype, 'text').mockImplementation((text, _x, _y, style) => { if (text === 'ответ') sizes.add(style.size); });
    const filled: SheetRequest[] = [
      { id: 'letter', answers: { text: 'ответ' } }, { id: 'warm', answers: [{ source: 'ответ', text: 'ответ' }] },
      { id: 'belief', answers: { belief: 'ответ', forList: ['ответ'], againstList: ['ответ'], reframe: 'ответ' } },
      { id: 'gratitude', answers: { id: 1, date: '2026-12-01', createdAt: '2026-12-01T10:00:00Z', items: ['ответ'] } },
    ];
    filled.forEach((r) => renderSheet(buildSheet(r, ty), FONTS));
    spy.mockRestore();
    expect([...sizes]).toEqual([10.5]);
  });

  it('длинное своё задание не уходит за край листа', () => {
    const lines = drawn({ id: 'own_task', text: `${'Позвонить другу и рассказать. '.repeat(330)}Конец` });
    expect(Math.max(...lines.map((l) => l.y))).toBeLessThan(297 - 10);
    expect(lines.some((l) => l.text.endsWith('Конец'))).toBe(true);
  });

  it('концептуализация: ответы на листе, заголовок раздела не висит один внизу страницы', () => {
    const parts = Array.from({ length: 14 }, (_, n) => ({ title: `Глава ${n}`, items: [{ head: 'Запрос', lines: [{ label: 'Цель', text: 'Говорить прямо. '.repeat(12) }] }] }));
    const lines = drawn({ id: 'case', answers: { name: null, facts: '5 месяцев, 18 сессий', parts } });
    expect(lines.some((l) => l.text.includes('18 сессий'))).toBe(true);
    expect(lines.filter((l) => l.text.startsWith('Цель: Говорить'))).toHaveLength(14);
    expect(Math.max(...lines.filter((l) => l.text.startsWith('Глава ')).map((l) => l.y))).toBeLessThan(297 - 30);
  });

  it('пустая запись благодарности не роняет лист', () => {
    expect(pages({ id: 'gratitude', answers: { id: 1, date: '2026-12-01', createdAt: '2026-12-01T10:00:00Z', items: [''] } })).toBe(1);
  });

  it('день записи не съезжает западнее UTC', () => {
    const sheet = buildSheet({ id: 'gratitude', answers: { id: 1, date: '2026-12-01', createdAt: '2026-12-01T10:00:00Z', items: ['чай'] } }, ty);
    expect(sheet.date).toEqual({ kind: 'day', value: '1 декабря 2026 г.' });
  });

  it('ответы стоят у своих вопросов', () => {
    const sheet = buildSheet({ id: 'mode_diary', answers: { id: 1, createdAt: '2026-12-01T10:00:00Z', modeId: 'vulnerable_child', situation: 'звонок', healthyResponse: 'ты не один' } }, ty);
    const rows = sheet.blocks[0].kind === 'rows' ? sheet.blocks[0].rows : [];
    expect(rows.find((r) => r.title === 'Что произошло?')?.answer).toBe('звонок');
    expect(rows.find((r) => r.title === 'Какой режим включился?')?.answer).toBe('Уязвимый Ребёнок');
    expect(rows.at(-1)?.answer).toBe('ты не один');
    expect(sheet.date).toEqual({ kind: 'day', value: expect.stringContaining('декабря 2026') as string });
  });

  it('приметы фразы отмечены в своей колонке', () => {
    const sheet = buildSheet({ id: 'phrase', answers: { phrase: 'ф', marks: ['goal'], rewrite: '' } }, ty);
    const grid = sheet.blocks[1];
    const [goal, notok] = grid.kind === 'grid' ? grid.cells ?? [] : [];
    expect([goal[1].checked, goal[2].checked]).toEqual([false, true]);
    expect([notok[1].checked, notok[2].checked]).toEqual([true, false]);
  });
});

describe('ссылка на бланк', () => {
  it('туда и обратно: лист, схема и обращение', () => {
    const path = blankSheetPath({ id: 'schema', schemaId: 'mistrust' }, 'vy')!;
    const url = new URL(path, 'https://x.test');
    expect(sheetFromPath(url.pathname.split('/')[2], url.searchParams)).toEqual({ request: { id: 'schema', schemaId: 'mistrust' }, form: 'vy' });
  });

  it('ответы и текст своего задания в адрес не попадают', () => {
    expect(blankSheetPath({ id: 'letter', answers: { text: 'личное' } }, 'ty')).toBeNull();
    expect(blankSheetPath({ id: 'own_task', text: 'личное' }, 'ty')).toBeNull();
  });

  it('неизвестный лист — null', () => {
    expect(sheetFromPath('nope', new URLSearchParams())).toBeNull();
    expect(sheetFromPath('own_task', new URLSearchParams())).toBeNull();
  });
});
