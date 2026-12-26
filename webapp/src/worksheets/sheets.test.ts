import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../../shared/src/exercises/exerciseCatalog';
import { TASK_OPTIONS } from '../components/taskCreate/taskOptions';
import { renderSheet } from './pdf/renderSheet';
import { buildSheet } from './sheets/buildSheet';
import type { SheetRequest } from './sheets/request';
import { blankSheetPath, sheetFromPath } from './sheetLinks';
import { taskSheets } from './taskSheets';

const font = (f: string) => readFileSync(`public/fonts/pdf/${f}.ttf`).toString('base64');
const FONTS = { serif: font('literata-400'), text: font('manrope-400'), medium: font('manrope-500'), bold: font('manrope-700') };
const ty = (t: string) => t;
const vy = (_: string, v: string) => v;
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

  it('у каждого задания из списка назначения есть лист', () => {
    const without = TASK_OPTIONS.filter((o) => taskSheets({ type: o.type, text: o.type === 'custom' ? 'Позвонить другу' : '' }).length === 0);
    expect(without.map((o) => o.type)).toEqual([]);
  });

  it('тест схем и пустое своё задание — без листа', () => {
    expect(taskSheets({ type: 'ysq_test', text: '' })).toEqual([]);
    expect(taskSheets({ type: 'custom', text: '  ' })).toEqual([]);
  });

  it('карточка схемы из задания — лист этой схемы', () => {
    expect(taskSheets({ type: 'schema_intro', text: 'mistrust' })[0].request).toEqual({ id: 'schema', schemaId: 'mistrust' });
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
