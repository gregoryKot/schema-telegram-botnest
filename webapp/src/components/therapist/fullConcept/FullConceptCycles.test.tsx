// @vitest-environment jsdom
// Главы 6–8 на экране: нить случая, цели, удаление с подтверждением, источники подсказок.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Doc } from './fcTypes';

const store: { data: Doc; version: number } = { data: {}, version: 0 };
vi.mock('../../../api', () => ({
  reportClientError: vi.fn(),
  api: {
    trackEvent: vi.fn(),
    getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })),
    getTherapyPlan: vi.fn(() => Promise.resolve([{ id: 1, rubric: 'relationship', text: 'называть паузу', status: 'active' }])),
    getSessionWork: vi.fn(() => Promise.reject(new Error('нет сети'))),
    getFullConcept: vi.fn(() => Promise.resolve({ data: store.data, version: store.version ? String(store.version) : null, unreadable: false })),
    saveFullConcept: vi.fn((_id: string, body: { patch: Doc }) => {
      store.data = { ...store.data, ...body.patch };
      store.version += 1;
      return Promise.resolve({ data: store.data, version: String(store.version), unreadable: false });
    }),
  },
}));
import { makeClient, makeClientDetail, partialConcept } from '../clientDetail.test-helpers';
import { FullConceptEntry } from './FullConceptEntry';

beforeEach(() => { Object.assign(store, { data: {}, version: 0 }); vi.clearAllMocks(); });
afterEach(cleanup);

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const saved = (check: () => void) => waitFor(check, { timeout: 3000 });
async function open(chapter: RegExp) {
  const detail = makeClientDetail({
    selectedClient: makeClient(),
    concept: partialConcept({ goals: 'говорить о своём' }),
  });
  render(<FullConceptEntry detail={detail} />, { wrapper: MemoryRouter });
  click('Полная концептуализация');
  const toc = await screen.findByRole('navigation', { name: 'Главы' }, { timeout: 20000 });
  fireEvent.click(within(toc).getByRole('button', { name: chapter }));
}

describe('FullConcept: главы 6–8', () => {
  it('случай появляется с первым ответом; пустой второй удаляется без вопроса', async () => {
    await open(/Как это повторяется/);
    expect(screen.queryByRole('button', { name: '+ случай' })).toBeNull();
    fireEvent.change(screen.getByLabelText('Один недавний эпизод'), { target: { value: 'не ответили' } });
    await saved(() => expect(store.data.cycles?.items?.[0]?.event).toBe('не ответили'));
    click('+ случай');
    await saved(() => expect(store.data.cycles?.items).toHaveLength(2));
    click('Удалить случай');
    expect(screen.queryByRole('dialog', { name: /^Удалить/ })).toBeNull();
    await saved(() => expect(store.data.cycles?.items).toHaveLength(1));
    click('Удалить случай');
    click('Удалить');
    await saved(() => expect(store.data.cycles?.items).toEqual([]));
  });

  it('режим, снятый в главе 5, в цепочке остаётся; выбор в главу 5 не пишется', async () => {
    store.data = { cycles: { items: [{ id: 'a', event: 'ссора', childModeIds: ['angry_child'] }] } };
    store.version = 1;
    await open(/Как это повторяется/);
    // Открыто первое пустое звено; заполненное читается без открытия.
    expect(screen.getByRole('button', { name: /Что поднялось внутри/ }).textContent).toContain('Сердитый Ребёнок');
    click(/^Отстранённый Защитник/);
    await saved(() => expect(store.data.cycles?.items?.[0]?.copingModeIds).toEqual(['detached_protector']));
    expect(store.data.modes).toBeUndefined();
    click(/Что поднялось внутри/);
    expect(screen.getByRole('button', { name: /Сердитый Ребёнок/, pressed: true })).toBeTruthy();
    click('Разобрать режимы →');
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Какие детские режимы включаются чаще?');
  });

  it('мы с клиентом: оценка сотрудничества и пункт плана подсказкой', async () => {
    await open(/Мы с клиентом/);
    click('Дальше');
    click('Дальше');
    fireEvent.click(within(screen.getByRole('group', { name: 'Сотрудничество' })).getByRole('button', { name: '4' }));
    await saved(() => expect(store.data.relation?.alliance?.score).toBe(4));
    click('Дальше');
    click(/Что мешает и какой шаг/);
    click('Взять: называть паузу');
    await saved(() => expect(store.data.relation?.bond?.improve).toBe('называть паузу'));
  });

  it('типовое слово тапом дописывается в поле и из ряда пропадает', async () => {
    await open(/Мы с клиентом/);
    click('тепло и интерес');
    await saved(() => expect(store.data.relation?.helpful).toBe('тепло и интерес'));
    expect(screen.queryByRole('button', { name: 'тепло и интерес' })).toBeNull();
  });

  it('цель из концептуализации: взял, открыл, удалил с подтверждением', async () => {
    await open(/Цели/);
    click('Взять: говорить о своём');
    await saved(() => expect(store.data.goals?.items?.[0]?.title).toBe('говорить о своём'));
    click('говорить о своём');
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Что должно измениться?');
    click('Удалить цель');
    click('Удалить');
    await saved(() => expect(store.data.goals?.items).toEqual([]));
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('К чему идём?');
  });
});
