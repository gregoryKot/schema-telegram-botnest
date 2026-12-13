// @vitest-environment jsdom
// Шов «источник пункта → справочник»: пункт «Безопасность» с адресом поля запроса открывает лист запроса.
import { describe, it, expect, vi } from 'vitest';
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
vi.mock(
  '../../../../../shared/src/therapy/conceptGraph/guideLoader',
  async () => {
    const guide = await import('../../../../../shared/src/schemaTherapy/guide');
    return { useGuide: () => guide };
  },
);

import { ClientPlanTab } from './ClientPlanTab';
import { makeClientDetail } from '../clientDetail.test-helpers';

const item: PlanItem = {
  id: 1,
  rubric: 'safety',
  text: 'Договориться о плане на случай кризиса',
  status: 'planned',
  position: 0,
  sourceAddress: 'concern:bpd/crisis',
  source: null,
  taskId: null,
  phaseId: null,
  createdAt: '2026-11-17T00:00:00.000Z',
  updatedAt: '2026-11-17T00:00:00.000Z',
};

describe('ClientPlanTab — источник пункта', () => {
  it('«Безопасность» первой группой; тап по источнику открывает лист запроса', async () => {
    h.getTherapyPlan.mockResolvedValue([item]);
    const client = {
      telegramId: 7, urlCode: 'aaaaaaah',
      name: 'Анна',
    } as unknown as TherapyClientSummary;
    render(
      <MemoryRouter>
        <ClientPlanTab
          selectedClient={client}
          detail={makeClientDetail({ localConcept: {} })}
        />
      </MemoryRouter>,
    );
    await screen.findByText(item.text);
    expect(screen.getAllByRole('heading', { level: 3 })[0].textContent).toBe(
      'Безопасность',
    );
    fireEvent.click(
      await screen.findByRole('button', {
        name: /Из справочника: .*Пограничное/,
      }),
    );
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(h.trackEvent).toHaveBeenCalledWith('cabinet_guide_concern_open');
  });
});
