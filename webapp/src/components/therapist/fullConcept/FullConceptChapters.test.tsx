// @vitest-environment jsdom
// Главы 4–5 на экране: выбрал → разобрал → снял только через подтверждение.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Doc } from './fcTypes';

const store: { data: Doc; version: number } = { data: {}, version: 0 };
const guideOpen = vi.fn();
vi.mock('../../../api', () => ({
  reportClientError: vi.fn(),
  api: {
    trackEvent: vi.fn(),
    getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })),
    getFullConcept: vi.fn(() => Promise.resolve({ data: store.data, version: store.version ? String(store.version) : null, unreadable: false })),
    saveFullConcept: vi.fn((_id: string, body: { patch: Doc }) => {
      store.data = { ...store.data, ...body.patch };
      store.version += 1;
      return Promise.resolve({ data: store.data, version: String(store.version), unreadable: false });
    }),
  },
}));
// Вместо листов справочника — проба: виден ли им клиент, которому можно «Добавить в концептуализацию».
vi.mock('../guide/useConceptGuide', async () => {
  const { useGuideClient } = await import('../guide/guideClientContext');
  const Probe = () => <span>{useGuideClient() ? 'с записью в концептуализацию' : 'только чтение'}</span>;
  return { useConceptGuide: () => ({ open: guideOpen, sheets: <Probe /> }) };
});
import { makeClient, makeClientDetail } from '../clientDetail.test-helpers';
import { GuideClientContext } from '../guide/guideClientContext';
import { FullConceptEntry } from './FullConceptEntry';

beforeEach(() => { Object.assign(store, { data: {}, version: 0 }); vi.clearAllMocks(); });
afterEach(cleanup);

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
async function open(chapter: RegExp) {
  render(<FullConceptEntry detail={makeClientDetail({ selectedClient: makeClient() })} />, { wrapper: MemoryRouter });
  click('Полная концептуализация');
  const toc = await screen.findByRole('navigation', { name: 'Главы' }, { timeout: 20000 });
  fireEvent.click(within(toc).getByRole('button', { name: chapter }));
}
/** Плашка выбранного в вопросе (в раскрытом «Все …» тот же выбор виден ещё раз). */
const unpick = (name: RegExp) => fireEvent.click(screen.getAllByRole('button', { name, pressed: true })[0]);
const saved = (check: () => void) => waitFor(check, { timeout: 3000 });
const heading = () => screen.getByRole('heading', { level: 3 }).textContent;

describe('FullConcept: главы 4–5', () => {
  it('схема с записью снимается только через подтверждение, без записи — сразу', async () => {
    store.data = { schemas: { main: [{ schemaId: 'mistrust', experience: 'замирает' }] } };
    store.version = 1;
    await open(/Главные схемы/);
    // Частых схем нет — список открыт сразу, «Свернуть» на месте.
    expect(screen.getByRole('button', { name: 'Свернуть' })).toBeTruthy();
    click(/^Покинутость/);
    unpick(/^Покинутость/);
    expect(screen.queryByRole('dialog', { name: /^Убрать/ })).toBeNull();
    unpick(/^Недоверие/);
    click('Оставить');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /^Убрать/ })).toBeNull());
    unpick(/^Недоверие/);
    click('Убрать');
    await saved(() => expect(store.data.schemas?.main).toEqual([]));
  });

  it('Здоровый Взрослый: отметка сохраняется, под отмеченной стороной — «+ пример»', async () => {
    await open(/Режимы/);
    expect(heading()).toBe('Где оживает Счастливый Ребёнок?');
    click('Дальше');
    expect(heading()).toBe('На что уже можно опереться?');
    expect(screen.queryByRole('button', { name: '+ пример' })).toBeNull();
    const row = () => within(screen.getByRole('group', { name: 'Замечать и выдерживать чувства' }));
    fireEvent.click(row().getByRole('button', { name: 'местами' }));
    click('+ пример');
    fireEvent.change(screen.getByLabelText('Пример из жизни'), { target: { value: 'назвала злость' } });
    await saved(() => expect(store.data.modes?.healthy?.feel).toEqual({ level: 2, note: 'назвала злость' }));
    fireEvent.click(row().getByRole('button', { name: /местами/ }));
    await saved(() => expect(store.data.modes?.healthy?.feel?.level).toBeUndefined());
  });

  it('копинг: заголовок идёт за открытым полем; «В справочнике» открывает этот режим', async () => {
    store.data = { modes: { copings: [{ modeId: 'detached_protector' }] } };
    store.version = 1;
    await open(/Режимы/);
    for (let i = 0; i < 4; i += 1) click('Дальше');
    expect(heading()).toBe('Какие копинги главные?');
    click('Дальше');
    expect(heading()).toBe('Когда включается Отстранённый Защитник?');
    click(/Чем вредит/);
    expect(heading()).toBe('Чем вредит Отстранённый Защитник?');
    fireEvent.change(screen.getByLabelText('Чем вредит'), { target: { value: 'теряет близких' } });
    await saved(() => expect(store.data.modes?.copings?.[0].cost).toBe('теряет близких'));
    click('В справочнике →');
    expect(guideOpen).toHaveBeenCalledWith({ kind: 'mode', id: 'detached_protector' });
    click('+ копинг');
    expect(heading()).toBe('Какие копинги главные?');
  });

  it('лист справочника из разбора не предлагает писать в концептуализацию', async () => {
    const card = { client: { id: 'x', name: 'Елена' }, modeIds: [], schemaIds: [], concernIds: [], onAdd: vi.fn(), onRemove: vi.fn() };
    render(
      <GuideClientContext.Provider value={card}><FullConceptEntry detail={makeClientDetail({ selectedClient: makeClient() })} /></GuideClientContext.Provider>,
      { wrapper: MemoryRouter },
    );
    click('Полная концептуализация');
    expect(await screen.findByText('только чтение', {}, { timeout: 20000 })).toBeTruthy();
  });
});
