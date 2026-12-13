// @vitest-environment jsdom
// «Показ экрана» в «Справочнике»: блока «У клиентов» нет, клиентов не грузим; выбранный до включения
// клиент пропадает с плашки сразу — общий контент остаётся.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GuideReference } from './GuideReference';
import { setScreenShare } from '../../components/appShell/screenShareMode';

const h = vi.hoisted(() => ({
  getConceptIndex: vi.fn(), getTherapyClients: vi.fn(), trackEvent: vi.fn(), appendConceptualization: vi.fn(),
  getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })), getTherapyPlan: vi.fn(() => Promise.resolve([])),
}));
vi.mock('../../api', () => ({ api: h, reportClientError: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  h.getConceptIndex.mockResolvedValue({ clients: [{ urlCode: 'aaaaaaah', modeIds: ['vulnerable_child'], schemaIds: [], concernIds: [] }] });
  h.getTherapyClients.mockResolvedValue([{ telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' }]);
});
afterEach(() => { localStorage.clear(); });

const mount = () => render(<MemoryRouter><GuideReference onRetry={() => {}} /></MemoryRouter>);
const openMode = async () => {
  fireEvent.click(await screen.findByRole('button', { name: /Детские режимы/ })); // запись — после тапа по группе
  fireEvent.click(await screen.findByRole('button', { name: /Уязвимый Ребёнок/ }));
};

describe('«Справочник» при показе экрана', () => {
  it('лист режима без «У клиентов» и без имён; список клиентов не запрашивается', async () => {
    setScreenShare(true);
    mount();
    await openMode();
    await screen.findByRole('region', { name: 'Связано' });
    expect(screen.queryByRole('region', { name: 'У клиентов' })).toBeNull();
    expect(document.body.textContent).not.toContain('Анна');
    expect(h.getTherapyClients).not.toHaveBeenCalled();
  });

  it('клиент, выбранный до включения, исчезает с плашки сразу', async () => {
    mount();
    await openMode();
    const block = await screen.findByRole('region', { name: 'У клиентов' });
    fireEvent.click(within(block).getByRole('button', { name: 'Анна' }));
    expect(await screen.findByText('Для клиента: Анна')).toBeTruthy();
    act(() => setScreenShare(true));
    expect(document.body.textContent).not.toContain('Анна');
  });
});
