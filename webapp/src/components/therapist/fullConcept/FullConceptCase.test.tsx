// @vitest-environment jsdom
// «Весь случай» на экране: вход из оглавления, переход к вопросу и назад, копирование и печать.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Doc } from './fcTypes';

const store: { data: Doc } = { data: {} };
vi.mock('../../../api', () => ({
  reportClientError: vi.fn(),
  api: {
    trackEvent: vi.fn(),
    getFullConcept: vi.fn(() => Promise.resolve({ data: store.data, version: '1', unreadable: false })),
    saveFullConcept: vi.fn(),
  },
}));
import { api } from '../../../api';
import { makeClient, makeClientDetail } from '../clientDetail.test-helpers';
import { FullConceptEntry } from './FullConceptEntry';

const writeText = vi.fn(() => Promise.resolve());
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(navigator, { clipboard: { writeText } });
  window.print = vi.fn();
});
afterEach(cleanup);

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
async function open(data: Doc) {
  store.data = data;
  render(<FullConceptEntry detail={makeClientDetail({ selectedClient: makeClient({ clientAlias: 'Анна Петрова' }) })} />, { wrapper: MemoryRouter });
  click('Полная концептуализация');
  await screen.findByRole('navigation', { name: 'Главы' }, { timeout: 20000 });
  click(/Весь случай целиком/);
}

const DATA: Doc = { person: { age: '34' }, schemas: { main: [{ schemaId: 'abandonment' }] }, goals: { comment: 'не спешить' } };

describe('Весь случай', () => {
  it('тап по части открывает её вопрос, «Весь случай» возвращает; раскрыта первая глава', async () => {
    await open(DATA);
    expect(screen.queryByRole('button', { name: /не спешить/ })).toBeNull();
    click(/Возраст/);
    expect(screen.getByRole('heading', { name: 'Кто этот человек?' })).toBeTruthy();
    click('Весь случай');
    click('Цели');
    click(/не спешить/);
    expect(screen.getByRole('heading', { name: 'К чему идём?' })).toBeTruthy();
    click('Весь случай');
    // раскрытое переживает переход к вопросу и назад
    expect(screen.getByRole('button', { name: /не спешить/ })).toBeTruthy();
    expect(api.saveFullConcept).not.toHaveBeenCalled();
  });

  it('раскрытое «ещё N» переживает переход к вопросу и назад', async () => {
    const needs = { safety: { score: 1 }, play: { score: 1 }, worth: { score: 1 }, limits: { score: 1 }, autonomy: { score: 1 } };
    await open({ ...DATA, roots: { needs } });
    const region = () => screen.getByRole('region', { name: 'Что ещё связать' });
    click(/^ещё \d+$/);
    const count = within(region()).getAllByRole('button').length;
    fireEvent.click(within(region()).getAllByRole('button')[0]);
    click('Весь случай');
    expect(within(region()).getAllByRole('button')).toHaveLength(count);
  });

  it('копирует и печатает без фамилии, «что ещё связать» наружу не уходит', async () => {
    await open(DATA);
    expect(screen.getByRole('region', { name: 'Что ещё связать' })).toBeTruthy();
    const menu = (item: string) => { click('Ещё действия'); fireEvent.click(screen.getByRole('menuitem', { name: item })); };
    menu('Скопировать текст');
    await screen.findByText('Скопировано');
    const text = (writeText.mock.calls[0] as unknown as [string])[0];
    expect(text).toContain('Разбор случая · Анна\n');
    expect(text).not.toMatch(/Петрова|без цели/);
    expect(api.trackEvent).toHaveBeenCalledWith('concept_full_copied');
    menu('Печать');
    await waitFor(() => expect(window.print).toHaveBeenCalled());
    const sheet = document.querySelector('.prt-sheet') as HTMLElement;
    expect(within(sheet).getByRole('heading', { name: 'Разбор случая · Анна' })).toBeTruthy();
    expect(sheet.textContent).not.toMatch(/Петрова|без цели/);
    expect(within(sheet).queryByRole('button')).toBeNull();
    expect(api.trackEvent).toHaveBeenCalledWith('concept_full_printed');
  });

  it('пустой случай: ни печати, ни копирования, есть вход в первый вопрос', async () => {
    await open({});
    expect(screen.queryByRole('button', { name: 'Ещё действия' })).toBeNull();
    click('К первому вопросу');
    expect(screen.getByRole('heading', { name: 'Кто этот человек?' })).toBeTruthy();
  });
});
