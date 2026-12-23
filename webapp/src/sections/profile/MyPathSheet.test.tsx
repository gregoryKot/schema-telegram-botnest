// @vitest-environment jsdom
// «Путь терапии» у клиента: строка в карточке «Терапевт» видна, только когда терапевт включил показ
// (relation.pathShown); лист — этапы по порядку и где работа сейчас, без рабочего терапевта; терапевт
// успел выключить показ (404) — спокойная строка; сбой сети — отчёт наверх.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { TherapyRelationInfo } from '../../api';

const { getMyTherapyPath, trackEvent, reportClientError, FakeApiError } = vi.hoisted(() => {
  class FakeApiError extends Error {
    readonly status: number;
    constructor(status: number) {
      super(`HTTP ${status}`);
      this.status = status;
    }
  }
  return { getMyTherapyPath: vi.fn(), trackEvent: vi.fn(), reportClientError: vi.fn(), FakeApiError };
});
vi.mock('../../api', () => ({
  api: {
    getMyTherapyPath, trackEvent, getFormerTherapist: vi.fn(),
    getClientBooking: vi.fn(() => Promise.resolve({ eligible: false, upcoming: [] })),
  },
  ApiError: FakeApiError,
  reportClientError,
}));

import { TherapistCard } from './TherapistCard';
import { myPathStates, myPathWeek } from './useMyPath';

const relation = (pathShown: boolean): TherapyRelationInfo => ({
  role: 'client', status: 'active', partnerName: 'Мария', code: 'ABC',
  nextSession: null, conceptSharedAt: null, pathShown,
});
const view = { phases: ['Оценка', 'Изменения', 'Завершение'], current: 1, week: 6, weeks: 36 };

const mount = (r: TherapyRelationInfo) => render(<MemoryRouter><TherapistCard relation={r} /></MemoryRouter>);
const row = () => screen.queryByRole('button', { name: /Путь терапии/ });

beforeEach(() => vi.clearAllMocks());
afterEach(() => cleanup());

describe('TherapistCard → «Путь терапии»', () => {
  it('терапевт не показал путь — строки нет, запроса нет', () => {
    mount(relation(false));
    expect(row()).toBeNull();
    expect(getMyTherapyPath).not.toHaveBeenCalled();
  });

  it('показал — лист с этапами, «мы здесь» и неделей; событие открытия; «Закрыть» закрывает', async () => {
    getMyTherapyPath.mockResolvedValue(view);
    mount(relation(true));
    fireEvent.click(row()!);
    const dialog = screen.getByRole('dialog', { name: 'Путь терапии' });
    expect(await screen.findByText('Неделя 6 из 36')).toBeTruthy();
    const current = dialog.querySelector('[aria-current="step"]');
    expect(current?.textContent).toMatch(/Изменения.*Идёт сейчас/);
    expect(screen.getByText('Оценка').parentElement?.textContent).toMatch(/Пройден/);
    await waitFor(() => expect(trackEvent).toHaveBeenCalledWith('therapy_path_client_opened'));
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('терапевт успел выключить показ (404) — спокойная строка, без отчёта и события', async () => {
    getMyTherapyPath.mockRejectedValue(new FakeApiError(404));
    mount(relation(true));
    fireEvent.click(row()!);
    expect(await screen.findByText(/Терапевт сейчас не показывает путь/)).toBeTruthy();
    expect(reportClientError).not.toHaveBeenCalled();
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('сбой сети — сообщение и отчёт наверх', async () => {
    getMyTherapyPath.mockRejectedValue(new FakeApiError(500));
    mount(relation(true));
    fireEvent.click(row()!);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(reportClientError).toHaveBeenCalledWith(expect.objectContaining({ section: 'profile.myPath' }));
  });
});

describe('подписи пути (useMyPath)', () => {
  it('ничего не идёт — статусов нет; неделя за сроком или без срока — без «из»; до старта — нет', () => {
    expect(myPathStates({ ...view, current: -1 })).toEqual([null, null, null]);
    expect(myPathStates(view)).toEqual(['Пройден', 'Идёт сейчас', 'Впереди']);
    expect(myPathWeek({ ...view, week: 40 })).toBe('Неделя 40');
    expect(myPathWeek({ ...view, weeks: null })).toBe('Неделя 6');
    expect(myPathWeek({ ...view, week: null })).toBeNull();
  });
});
