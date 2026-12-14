// @vitest-environment jsdom
// Справочник на вкладке плана: вход в поиск есть при любом плане; текст пункта из справочника открывает запись-источник.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { TherapyClientSummary } from '../../../api';

const h = vi.hoisted(() => ({
  getTherapyPlan: vi.fn(),
  trackEvent: vi.fn(),
  getPlanWork: vi.fn(() => Promise.resolve({ entries: [] as unknown[] })),
  getGuideMarks: () => Promise.resolve({ marks: [] }),
  getTherapyPath: vi.fn(() => Promise.resolve({ path: null as unknown })),
}));
vi.mock('../../../api', () => ({ api: h, reportClientError: vi.fn() }));
vi.mock('../../../../../shared/src/therapy/conceptGraph/guideLoader', async () => {
  const guide = await import('../../../../../shared/src/schemaTherapy/guide');
  return { useGuide: () => guide };
});

import { ClientPlanTab } from './ClientPlanTab';
import { makeClientDetail } from '../clientDetail.test-helpers';

const base: PlanItem = {
  id: 1, rubric: 'session', text: 'Работа со стульями', status: 'planned', position: 0,
  sourceAddress: 'technique:chairwork/summary', source: null, taskId: null, phaseId: null,
  createdAt: '2026-11-17T00:00:00.000Z', updatedAt: '2026-11-17T00:00:00.000Z',
};
const own: PlanItem = { ...base, id: 2, position: 1, text: 'Обсудить отпуск', sourceAddress: null };

function show(items: PlanItem[]) {
  h.getTherapyPlan.mockResolvedValue(items);
  const client = { telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' } as unknown as TherapyClientSummary;
  render(<MemoryRouter><ClientPlanTab selectedClient={client} detail={makeClientDetail({ localConcept: {} })} /></MemoryRouter>);
}

describe('ClientPlanTab — справочник при любом плане', () => {
  beforeEach(() => vi.clearAllMocks());

  it('в плане есть пункты, советов нет — поиск по справочнику на месте и открывает справочник клиента', async () => {
    show([base, own]);
    await screen.findByText(own.text);
    fireEvent.click(screen.getByRole('button', { name: 'Найти в справочнике →' }));
    expect(await screen.findByRole('searchbox', { name: 'Найти в справочнике' })).toBeTruthy();
    expect(h.getTherapyPlan).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Назад' })); // закрыли справочник — план перечитан
    await waitFor(() => expect(h.getTherapyPlan).toHaveBeenCalledTimes(2));
  });

  it('план пуст — тот же вход в поиск', async () => {
    show([]);
    expect(await screen.findByRole('button', { name: 'Найти в справочнике →' })).toBeTruthy();
  });

  it('текст пункта из справочника открывает лист техники; свой пункт — обычный текст', async () => {
    show([base, own]);
    expect((await screen.findByText(own.text)).closest('button')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: base.text }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(h.trackEvent).toHaveBeenCalledWith('concept_guide_technique_open');
  });
});
