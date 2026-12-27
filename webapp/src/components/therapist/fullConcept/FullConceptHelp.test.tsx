// @vitest-environment jsdom
// Объяснения на экране: раскрываются тапом, пример только читается и никуда не пишется.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Doc } from './fcTypes';

const save = vi.fn((_id: string, body: { patch: Doc }) => Promise.resolve({ data: body.patch, version: '1', unreadable: false }));
const copied = vi.fn((_text: string) => Promise.resolve());
vi.mock('../../../api', () => ({
  reportClientError: vi.fn(),
  api: {
    trackEvent: vi.fn(),
    getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })),
    getFullConcept: vi.fn(() => Promise.resolve({ data: {}, version: null, unreadable: false })),
    saveFullConcept: (id: string, body: { patch: Doc }) => save(id, body),
  },
}));
import { api } from '../../../api';
import { makeClient, makeClientDetail } from '../clientDetail.test-helpers';
import { FC_EXAMPLE } from './help/fcExample';
import { FC_HELP } from './help/fcHelp';
import { SPHERE_MARKS } from './help/fcMarks';
import { FC_SCREEN_CHAPTERS } from './fcChapters';
import { FullConceptEntry } from './FullConceptEntry';
import { FC_HELP_WIDE } from './useFcHelp';

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(navigator, { clipboard: { writeText: copied } });
});
afterEach(() => { cleanup(); Reflect.deleteProperty(window, 'matchMedia'); });

/** Широкий экран: объяснение стоит колонкой справа. */
function wide() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (q: string) => ({ matches: q === FC_HELP_WIDE, addEventListener: () => undefined, removeEventListener: () => undefined }),
  });
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
async function open() {
  render(<FullConceptEntry detail={makeClientDetail({ selectedClient: makeClient() })} />, { wrapper: MemoryRouter });
  click('Полная концептуализация');
  return screen.findByRole('navigation', { name: 'Главы' }, { timeout: 20000 });
}
// На экране есть и другой role="status" — строка сохранения в шапке.
const mark = () => document.querySelector('.fc-mark')?.textContent;
const EXAMPLE_TEXTS = Object.values(FC_EXAMPLE).flatMap((e) => e.lines.map(([, text]) => text)).filter((t) => t.length > 20);

describe('FullConcept: объяснения', () => {
  it('подсказка видна сразу, объяснение и пример — по тапу; под вопросом сворачиваются с переходом', async () => {
    const toc = await open();
    fireEvent.click(within(toc).getByRole('button', { name: /Человек и запрос/ }));
    expect(screen.getByText(FC_HELP.person.hint)).toBeTruthy();
    expect(screen.queryByText(FC_HELP.person.why)).toBeNull();
    click('Зачем и пример');
    expect(screen.getByText(FC_HELP.person.why)).toBeTruthy();
    expect(screen.queryByText('Пример · вымышленный случай')).toBeNull();
    click('Показать пример ▾');
    expect(screen.getByText('Пример · вымышленный случай')).toBeTruthy();
    // Заголовок примера совпадает с вопросом — второй раз не пишется.
    expect(screen.getAllByText('Кто этот человек?')).toHaveLength(1);
    click('Дальше');
    expect(screen.getByText(FC_HELP.reason.hint)).toBeTruthy();
    expect(screen.queryByText(FC_HELP.reason.why)).toBeNull();
  });

  it('на широком экране объяснение с примером раскрыто сразу и остаётся на следующем вопросе', async () => {
    wide();
    const toc = await open();
    fireEvent.click(within(toc).getByRole('button', { name: /Человек и запрос/ }));
    expect(screen.getByText(FC_HELP.person.why)).toBeTruthy();
    expect(screen.getByText('Пример · вымышленный случай')).toBeTruthy();
    click('Дальше');
    expect(screen.getByText(FC_HELP.reason.why)).toBeTruthy();
    click('Свернуть объяснение');
    expect(screen.queryByText(FC_HELP.reason.why)).toBeNull();
  });

  it('длинный пример: в колонке первые поля и «дальше» по тапу, под вопросом — сразу целиком', async () => {
    const last = FC_EXAMPLE.cycle.lines[FC_EXAMPLE.cycle.lines.length - 1][1];
    wide();
    const toc = await open();
    fireEvent.click(within(toc).getByRole('button', { name: /Как это повторяется/ }));
    expect(screen.getByText(FC_EXAMPLE.cycle.lines[0][1])).toBeTruthy();
    expect(screen.queryByText(last)).toBeNull();
    click('Пример дальше ▾');
    expect(screen.getByText(last)).toBeTruthy();
    cleanup();
    Reflect.deleteProperty(window, 'matchMedia');
    fireEvent.click(within(await open()).getByRole('button', { name: /Как это повторяется/ }));
    click('Зачем и пример');
    click('Показать пример ▾');
    expect(screen.getByText(last)).toBeTruthy();
  });

  it('зачем глава — в оглавлении у открытой главы; длинный список «как отвечать» раскрывается по тапу', async () => {
    const toc = await open();
    fireEvent.click(within(toc).getByRole('button', { name: /Как это повторяется/ }));
    const chapter = FC_SCREEN_CHAPTERS.find((c) => c.id === 'cycles');
    expect(within(screen.getByRole('navigation', { name: 'Главы' })).getByText(chapter?.about ?? '')).toBeTruthy();
    click('Зачем и пример');
    const how = FC_HELP.cycle.how;
    expect(screen.queryByText(how[how.length - 1])).toBeNull();
    click(`Все ${how.length} пунктов ▾`);
    expect(screen.getByText(how[how.length - 1])).toBeTruthy();
  });

  it('шкала: до выбора — опорные отметки, после — что значит выбранная', async () => {
    const toc = await open();
    fireEvent.click(within(toc).getByRole('button', { name: /Жизнь сейчас/ }));
    expect(mark()).toBe(SPHERE_MARKS.legend);
    click('4');
    expect(mark()).toBe(`4 — ${SPHERE_MARKS.by[4]}`);
  });

  it('пример целиком: с вопроса раскрыта его глава, «назад» возвращает к вопросу, записи нет', async () => {
    const toc = await open();
    fireEvent.click(within(toc).getByRole('button', { name: /Цели/ }));
    click('Зачем и пример');
    click('Весь пример целиком →');
    expect(screen.getByRole('heading', { name: 'Пример заполнения' })).toBeTruthy();
    expect(api.trackEvent).toHaveBeenCalledWith('concept_full_example');
    const chapters = [...document.querySelectorAll('details.fc-ex-chapter')] as HTMLDetailsElement[];
    expect(chapters).toHaveLength(8);
    expect(chapters.filter((d) => d.open).map((d) => d.querySelector('.fc-ex-title')?.textContent)).toEqual(['Цели']);
    expect(within(document.querySelector('.fc-ex') as HTMLElement).queryByRole('textbox')).toBeNull();
    click('‹ К вопросу');
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('К чему идём?');
    await new Promise((r) => setTimeout(r, 1500));
    expect(save).not.toHaveBeenCalled();
  });

  it('после просмотра примера в записи, «Всём случае» и тексте — только своё', async () => {
    await open();
    click('Пример заполнения →');
    click('‹ К главам');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Главы' })).getByRole('button', { name: /Человек и запрос/ }));
    click('Зачем и пример');
    fireEvent.change(screen.getByLabelText('Возраст'), { target: { value: '41' } });
    await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 3000 });
    expect(save.mock.calls[0][1].patch).toEqual({ person: { age: '41' } });
    fireEvent.click(screen.getByRole('button', { name: 'Весь случай целиком →' }));
    click('Скопировать текст');
    await waitFor(() => expect(copied).toHaveBeenCalled());
    const shown = `${document.body.textContent}\n${copied.mock.calls[0][0]}`;
    expect(EXAMPLE_TEXTS.length).toBeGreaterThan(30);
    expect(EXAMPLE_TEXTS.filter((t) => shown.includes(t))).toEqual([]);
  });
});
