// @vitest-environment jsdom
// Шов «записал по вопросам → закрыл → открыл → на месте»; поля вкладки уходят во вкладку; PDF без имени, пока имя не включили.
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Doc } from '../fcTypes';

const store: { data: Doc; version: number } = { data: {}, version: 0 };
const deliver = vi.hoisted(() => vi.fn().mockResolvedValue('saved'));
vi.mock('../../../../worksheets/deliverSheet', () => ({ deliverSheet: deliver }));
vi.mock('../../../../api', () => ({
  reportClientError: vi.fn(),
  api: {
    trackEvent: vi.fn(),
    getFullConcept: vi.fn(() => Promise.resolve({ data: store.data, version: store.version ? String(store.version) : null, unreadable: false })),
    saveFullConcept: vi.fn((_id: string, body: { patch: Doc }) => {
      store.data = { ...store.data, ...body.patch };
      store.version += 1;
      return Promise.resolve({ data: store.data, version: String(store.version), unreadable: false });
    }),
  },
}));
import { api } from '../../../../api';
import { makeClient, makeClientDetail } from '../../clientDetail.test-helpers';
import type { ClientDetail } from '../../clientSheetTypes';
import { EntryHarness } from '../entry.test-helpers';

beforeEach(() => { Object.assign(store, { data: {}, version: 0 }); vi.clearAllMocks(); deliver.mockResolvedValue('saved'); });
afterEach(cleanup);

function Card() {
  const [concept, setConcept] = useState<ClientDetail['localConcept']>({ goals: 'Прежняя цель' });
  const detail = makeClientDetail({
    selectedClient: makeClient({ name: 'Анна' }), localConcept: concept, patchConcept: (p) => setConcept((c) => ({ ...c, ...p })),
    activeModeIds: concept.modeIds ?? [], activeSchemaIds: concept.schemaIds ?? [],
  });
  return <><EntryHarness detail={detail} /><output>{JSON.stringify(concept)}</output></>;
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
async function open() {
  click('Заполнить по вопросам');
  await screen.findByRole('navigation', { name: 'Главы' }, { timeout: 20000 });
}
const chapter = (name: RegExp) => fireEvent.click(within(screen.getByRole('navigation', { name: 'Главы' })).getByRole('button', { name }));
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('Концептуализация по вопросам', () => {
  it('ответы и супервизия на месте после повторного открытия; запрос лёг во вкладку', async () => {
    render(<Card />, { wrapper: MemoryRouter });
    await open();
    expect(api.trackEvent).toHaveBeenCalledWith('concept_form_open');
    type('Возраст', '34');
    click('Дальше'); click('Дальше');
    type('Запрос', 'Говорить о чувствах');
    click('Дальше');
    type('Гипотеза', 'Молчит заранее');
    chapter(/Супервизия/);
    type('Запрос', 'Как не спасать?');
    await waitFor(() => expect(store.data.supervision?.items?.[0]).toMatchObject({ request: 'Как не спасать?', date: expect.any(String) }), { timeout: 5000 });
    expect(store.data).toMatchObject({ person: { age: '34' }, work: { problem: 'Молчит заранее' } });
    expect(store.data).not.toHaveProperty('tab');
    expect(screen.getByText(/"goals"/).textContent).toContain('"currentProblems":"Говорить о чувствах"');
    expect(screen.getByText(/"goals"/).textContent).toContain('Прежняя цель');

    cleanup();
    render(<Card />, { wrapper: MemoryRouter });
    await open();
    click(/Целиком и PDF/);
    for (const part of [/^Супервизия/]) click(part);
    expect(screen.getByText('Молчит заранее')).toBeTruthy();
    expect(screen.getByText('Как не спасать?')).toBeTruthy();
  });

  it('PDF: по умолчанию без имени, с именем — только когда терапевт включил', async () => {
    store.data = { work: { problem: 'Молчит заранее' } };
    store.version = 1;
    render(<Card />, { wrapper: MemoryRouter });
    await open();
    click(/Целиком и PDF/);
    click('Скачать PDF');
    await waitFor(() => expect(deliver).toHaveBeenCalledTimes(1));
    expect(deliver.mock.calls[0][0]).toMatchObject({ id: 'case', answers: { name: null } });
    expect(JSON.stringify(deliver.mock.calls[0][0])).not.toContain('Анна');
    await waitFor(() => expect(api.trackEvent).toHaveBeenCalledWith('sheet_download', { sheet: 'case', filled: true, place: 'concept' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Имя клиента в файле' }));
    click('Скачать PDF');
    await waitFor(() => expect(deliver).toHaveBeenCalledTimes(2));
    expect(deliver.mock.calls[1][0]).toMatchObject({ answers: { name: 'Анна' } });
  });

  it('супервизию добавляют и удаляют; записанную — через подтверждение', async () => {
    store.data = { supervision: { items: [{ id: 's1', date: '2026-12-01', request: 'Первый' }] } };
    store.version = 1;
    render(<Card />, { wrapper: MemoryRouter });
    await open();
    chapter(/Супервизия/);
    click('+ супервизия');
    await waitFor(() => expect(store.data.supervision?.items).toHaveLength(2), { timeout: 5000 });
    click(/^1 · /); // со второй супервизии у вкладок есть номера
    click('Удалить супервизию');
    expect(store.data.supervision?.items).toHaveLength(2);
    fireEvent.click(within(await screen.findByRole('dialog', { name: /Удалить супервизию 1/ })).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(store.data.supervision?.items?.map((x) => x.id)).not.toContain('s1'), { timeout: 5000 });
  });

  it('последний вопрос ведёт к документу; о записях терапевта в файле сказано прямо', async () => {
    render(<Card />, { wrapper: MemoryRouter });
    await open();
    expect(screen.getByRole('button', { name: 'Продолжить' })).toBeTruthy();
    chapter(/Супервизия/);
    type('Запрос', 'Как не спасать?');
    click('Дальше');
    click('Посмотреть целиком');
    expect(screen.getByRole('heading', { name: 'Концептуализация целиком' })).toBeTruthy();
    expect(screen.getByText(/В файле есть супервизия\. Он для коллег/)).toBeTruthy();
  });
});
