// @vitest-environment jsdom
// План приходит вместе с данными карточки: «Обзор» не показывает плитки сначала без него, потом с ним.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useClientDetail } from './useClientDetail';
import { makeClient } from './clientDetail.test-helpers';

vi.mock('../../api', () => {
  const empty = () => vi.fn(() => Promise.resolve([]));
  return {
    api: {
      getTherapyTasksForClient: empty(), getClientSchemaNotes: empty(), getClientModeNotes: empty(), getTherapyClientHistory: empty(), getClientDiary: empty(),
      getTherapistNotes: vi.fn(() => Promise.resolve({ notes: [], total: 0 })), getConceptualization: vi.fn(() => Promise.resolve(null)),
      getTherapyClientData: vi.fn(() => Promise.resolve(null)), getTherapyPlan: vi.fn(),
    },
    reportClientError: vi.fn(),
  };
});
import { api, reportClientError } from '../../api';
const getPlan = api.getTherapyPlan as unknown as ReturnType<typeof vi.fn>;
const item = (text: string) => ({ id: 1, status: 'active', text });
const anna = makeClient({ urlCode: 'aaaaaaab' });
const setup = () => renderHook(() => useClientDetail({ switchView: vi.fn(), setClients: vi.fn() })).result;
const texts = (r: ReturnType<typeof setup>) => r.current.clientPlan.items.map((i) => i.text);

beforeEach(() => { vi.clearAllMocks(); });

describe('план карточки', () => {
  it('карточка грузится, пока не пришёл и план', async () => {
    let answer!: (v: unknown) => void;
    getPlan.mockReturnValueOnce(new Promise((res) => { answer = res; }));
    const r = setup();
    let opened!: Promise<void>;
    await act(async () => { opened = r.current.openClient(anna); });
    expect(r.current.tabLoading).toBe(true);
    await act(async () => { answer([item('Первый')]); await opened; });
    expect(r.current.tabLoading).toBe(false);
    expect(texts(r)).toEqual(['Первый']);
  });

  it('сбой плана карточку не роняет, отмечен как сбой и ушёл отчётом', async () => {
    getPlan.mockRejectedValueOnce(new Error('net'));
    const r = setup();
    await act(async () => { await r.current.openClient(anna); });
    expect(r.current.loadFailed).toBe(false);
    expect(r.current.clientPlan).toEqual({ items: [], failed: true });
    expect(reportClientError).toHaveBeenCalledWith(expect.objectContaining({ message: 'therapy plan load failed' }));
  });

  it('возврат на «Обзор» перечитывает план; сбой повтора прежний план не стирает', async () => {
    getPlan.mockResolvedValueOnce([item('Старый')]);
    const r = setup();
    await act(async () => { await r.current.openClient(anna); });
    await act(async () => { r.current.setClientTab('plan'); });
    expect(getPlan).toHaveBeenCalledTimes(1);
    getPlan.mockResolvedValueOnce([item('Новый')]);
    await act(async () => { r.current.setClientTab('overview'); });
    expect(texts(r)).toEqual(['Новый']);
    await act(async () => { r.current.setClientTab('sessions'); });
    getPlan.mockRejectedValueOnce(new Error('net'));
    await act(async () => { r.current.setClientTab('overview'); });
    expect(texts(r)).toEqual(['Новый']);
    expect(r.current.clientPlan.failed).toBe(false);
  });

  it('поздний план прежнего клиента чужую карточку не меняет', async () => {
    getPlan.mockResolvedValue([item('Анна')]);
    const r = setup();
    await act(async () => { await r.current.openClient(anna, 'tasks'); });
    let late!: (v: unknown) => void;
    getPlan.mockReturnValueOnce(new Promise((res) => { late = res; }));
    await act(async () => { r.current.setClientTab('overview'); });
    getPlan.mockResolvedValue([item('Борис')]);
    await act(async () => { await r.current.openClient(makeClient({ urlCode: 'bbbbbbbc' })); });
    await act(async () => { late([item('Анна, поздний')]); });
    expect(texts(r)).toEqual(['Борис']);
  });

  it('медленное перечитывание не затирает пункты, поправленные на вкладке «План»', async () => {
    getPlan.mockResolvedValueOnce([item('Старый')]);
    const r = setup();
    await act(async () => { await r.current.openClient(anna, 'tasks'); });
    let late!: (v: unknown) => void;
    getPlan.mockReturnValueOnce(new Promise((res) => { late = res; }));
    await act(async () => { r.current.setClientTab('overview'); });
    await act(async () => { r.current.keepPlanItems([item('Поправлен')] as never); });
    await act(async () => { late([item('Старый')]); });
    expect(texts(r)).toEqual(['Поправлен']);
  });
});
