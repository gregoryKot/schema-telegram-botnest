// @vitest-environment jsdom
// Блок «Справочник советует» вкладки плана: пустая концептуализация, раскрытие/сворачивание, счётчик «в плане: N», тап по строке.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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

const client = { telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна' } as unknown as TherapyClientSummary;
const item = (id: number, sourceAddress: string | null): PlanItem => ({
  id, rubric: 'safety', text: `Пункт ${id}`, status: 'planned', position: id, sourceAddress, source: null,
  taskId: null, phaseId: null, createdAt: '2026-11-17T00:00:00.000Z', updatedAt: '2026-11-17T00:00:00.000Z',
});
const view = (detail = makeClientDetail({ selectedClient: client, localConcept: {}, activeModeIds: ['vulnerable_child'], activeSchemaIds: ['failure'], activeConcernIds: ['bpd'] })) =>
  render(<MemoryRouter><ClientPlanTab selectedClient={client} detail={detail} /></MemoryRouter>);

beforeEach(() => vi.clearAllMocks());

describe('ClientPlanTab — «Справочник советует»', () => {
  it('концептуализация пуста, план пуст: подсказки нет — пустое состояние плана одно', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    view(makeClientDetail({ selectedClient: client, localConcept: {} }));
    await screen.findByText('В плане пока пусто');
    expect(screen.queryByText(/здесь появятся советы справочника/)).toBeNull();
    expect(screen.queryByRole('tab', { name: 'По каналам' })).toBeNull();
    // цель пуста — плейсхолдер без ссылки на концептуализацию
    expect(screen.queryByText('из концептуализации →')).toBeNull();
  });

  it('концептуализация пуста, в плане есть пункты: подсказка со ссылкой на вкладку «Концептуализация»', async () => {
    h.getTherapyPlan.mockResolvedValue([item(1, null)]);
    const detail = makeClientDetail({ selectedClient: client, localConcept: {} });
    view(detail);
    await screen.findByText(/здесь появятся советы справочника/);
    fireEvent.click(screen.getByRole('button', { name: 'К концептуализации' }));
    expect(detail.setClientTab).toHaveBeenCalledWith('concept');
  });

  it('план пуст: блок раскрыт, строки — режим, схема, запрос; счётчика нет', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    view();
    expect(await screen.findByRole('button', { name: /Уязвимый Ребёнок/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Неуспешность/ })).toBeTruthy();
    expect(await screen.findByRole('button', { name: /Пограничное расстройство/ })).toBeTruthy();
    expect(screen.queryByText(/в плане:/)).toBeNull();
  });

  it('есть пункты: свёрнут до заголовка, раскрывается; «в плане: N» у своей строки', async () => {
    h.getTherapyPlan.mockResolvedValue([item(1, 'schema:failure/when'), item(2, 'schema:failure/coping.surrender'), item(3, null)]);
    view();
    const head = await screen.findByRole('button', { name: 'Справочник советует · 3' });
    expect(head.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Схема')).toBeNull();
    fireEvent.click(head);
    const row = (await screen.findByText('Схема')).closest('button')!;
    expect(row.textContent).toContain('в плане: 2');
    expect(screen.getByRole('button', { name: /Уязвимый Ребёнок/ }).textContent).not.toContain('в плане');
  });

  it('заголовок называет число записей-советов; раскрытый блок не схлопывается, когда в план добавили пункт', async () => {
    const { GuideClientContext } = await import('../guide/guideClientContext');
    const { PlanAdviceBlock } = await import('./PlanAdviceBlock');
    const ctx = { client: { telegramId: 7, urlCode: 'aaaaaaah' } as never, modeIds: ['vulnerable_child'], schemaIds: ['failure'], concernIds: ['bpd'] };
    const block = (items: PlanItem[]) => (
      <MemoryRouter><GuideClientContext.Provider value={ctx}><PlanAdviceBlock items={items} openSource={() => {}} onOpenConcept={() => {}} /></GuideClientContext.Provider></MemoryRouter>
    );
    const { rerender } = render(block([]));
    const head = await screen.findByRole('button', { name: 'Справочник советует · 3' });
    expect(head.getAttribute('aria-expanded')).toBe('true');
    rerender(block([item(1, 'schema:failure/when')]));
    expect(screen.getByRole('button', { name: 'Справочник советует · 3' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: /Неуспешность/ })).toBeTruthy();
  });

  it('тап по строке открывает лист записи и шлёт событие с from plan_advice', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    view();
    fireEvent.click(await screen.findByRole('button', { name: /Неуспешность/ }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(h.trackEvent).toHaveBeenCalledWith('guide_client_context_open', { from: 'plan_advice', kind: 'schema' });
  });

  it('клиент с режимом: строка заметки «Для терапевта» открывает её лист, событие kind note', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    view(makeClientDetail({ selectedClient: client, localConcept: {}, activeModeIds: ['vulnerable_child'] }));
    const note = (await screen.findAllByText('Для терапевта'))[0].closest('button')!;
    fireEvent.click(note);
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(h.trackEvent).toHaveBeenCalledWith('guide_client_context_open', { from: 'plan_advice', kind: 'note' });
  });

  it('клиент без режимов и схем: заметок нет', async () => {
    h.getTherapyPlan.mockResolvedValue([]);
    view(makeClientDetail({ selectedClient: client, localConcept: {}, activeConcernIds: ['bpd'] }));
    await screen.findByRole('button', { name: /Пограничное расстройство/ });
    expect(screen.queryByText('Для терапевта')).toBeNull();
  });
});
