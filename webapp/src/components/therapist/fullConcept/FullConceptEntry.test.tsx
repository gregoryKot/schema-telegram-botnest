// @vitest-environment jsdom
// Вход внизу вкладки и экран: записали ответ — он ушёл на сервер и виден после повторного открытия.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Doc } from './fcTypes';

const store: { data: Doc; version: number; unreadable: boolean; fail: boolean } = { data: {}, version: 0, unreadable: false, fail: false };
vi.mock('../../../api', () => ({
  reportClientError: vi.fn(),
  api: {
    trackEvent: vi.fn(),
    getFullConcept: vi.fn(() => (store.fail ? Promise.reject(new Error('net')) : Promise.resolve({ data: store.data, version: store.version ? String(store.version) : null, unreadable: store.unreadable }))),
    saveFullConcept: vi.fn((_id: string, body: { patch: Doc }) => {
      store.data = { ...store.data, ...body.patch };
      store.version += 1;
      return Promise.resolve({ data: store.data, version: String(store.version), unreadable: false });
    }),
  },
}));
import { api } from '../../../api';
import { makeClient, makeClientDetail } from '../clientDetail.test-helpers';
import { describeCrisisField } from '../../../test-support/crisisCardHarness';
import { FullConceptEntry } from './FullConceptEntry';

beforeEach(() => { Object.assign(store, { data: {}, version: 0, unreadable: false, fail: false }); vi.clearAllMocks(); });
afterEach(cleanup);

const detail = () => makeClientDetail({ selectedClient: makeClient({ memo: 'плохо спит' }) });
async function open() {
  render(<FullConceptEntry detail={detail()} />, { wrapper: MemoryRouter });
  fireEvent.click(screen.getByRole('button', { name: 'Полная концептуализация' }));
  await screen.findByRole('navigation', { name: 'Главы' }, { timeout: 20000 });
}

describe('FullConceptEntry', () => {
  it('записал — сохранилось — нашлось после повторного открытия; предложение берётся тапом', async () => {
    await open();
    expect(api.trackEvent).toHaveBeenCalledWith('concept_full_open');
    fireEvent.click(screen.getByRole('button', { name: 'Дальше' }));
    fireEvent.click(screen.getByRole('button', { name: 'Взять: плохо спит' }));
    await waitFor(() => expect(store.data.person?.reasonFirst).toBe('плохо спит'), { timeout: 3000 });
    cleanup();
    await open();
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Главы' })).getByRole('button', { name: /Человек и запрос/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Дальше' }));
    fireEvent.click(screen.getByRole('button', { name: /Тогда, в начале/ }));
    expect((screen.getByLabelText('Тогда, в начале') as HTMLTextAreaElement).value).toBe('плохо спит');
  });

  it('длинная трудность из предложения обрезается под предел; повторный тап снимает оценку', async () => {
    store.data = { life: { spheres: { work: { score: 2, note: 'я'.repeat(1000) } } } };
    store.version = 1;
    await open();
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Главы' })).getByRole('button', { name: /Жизнь сейчас/ }));
    fireEvent.click(screen.getByRole('button', { name: '1' }));
    fireEvent.click(screen.getByRole('button', { name: '1' }));
    expect(screen.getByRole('button', { name: '1' }).getAttribute('aria-pressed')).toBe('false');
    for (let i = 0; i < 5; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Дальше' }));
    fireEvent.click(screen.getByRole('button', { name: /^Взять: Работа и учёба/ }));
    await waitFor(() => expect(store.data.life?.problems?.[0]?.text).toHaveLength(1000), { timeout: 3000 });
  });

  it('не загрузилось — полей нет, «Повторить» перечитывает', async () => {
    store.fail = true;
    render(<FullConceptEntry detail={detail()} />, { wrapper: MemoryRouter });
    fireEvent.click(screen.getByRole('button', { name: 'Полная концептуализация' }));
    await screen.findByText(/Не загрузилось/, {}, { timeout: 20000 });
    expect(screen.queryByRole('textbox')).toBeNull();
    store.fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await screen.findByRole('navigation', { name: 'Главы' }, { timeout: 20000 });
  });

  it('нечитаемый документ не даёт писать', async () => {
    store.unreadable = true;
    render(<FullConceptEntry detail={detail()} />, { wrapper: MemoryRouter });
    fireEvent.click(screen.getByRole('button', { name: 'Полная концептуализация' }));
    await screen.findByText(/не прочиталось/, {}, { timeout: 20000 });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(api.saveFullConcept).not.toHaveBeenCalled();
  });

});

const type = (text: string) => fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: text } });

describeCrisisField('webapp/src/components/therapist/fullConcept/FcTexts.tsx', {
  open: async () => { await open(); fireEvent.click(screen.getByRole('button', { name: 'Продолжить' })); },
  enter: type,
});

describeCrisisField('webapp/src/components/therapist/fullConcept/FcProblems.tsx', {
  open: async () => {
    await open();
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Главы' })).getByRole('button', { name: /Жизнь сейчас/ }));
    for (let i = 0; i < 6; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Дальше' }));
    fireEvent.click(screen.getByRole('button', { name: '+ трудность' }));
  },
  enter: type,
});
