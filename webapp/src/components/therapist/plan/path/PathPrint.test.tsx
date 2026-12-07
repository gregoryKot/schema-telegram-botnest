// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { PathPrint } from './PathPrint';

const h = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock('../../../../api', () => ({ api: h }));

const path: TherapyPath = {
  id: 1, clientId: '7', startDate: '2026-01-12', templateId: null, shownToClient: false, createdAt: '', updatedAt: '',
  phases: [{ id: 1, position: 0, name: 'Оценка', goal: null, weeks: 4, templatePhaseId: null, startedAt: null, endedAt: null, criteriaDone: [], note: 'заметка' }],
};

describe('PathPrint', () => {
  it('«Печать» шлёт событие, рисует лист в body, зовёт печать (повторно — без afterprint) и убирает лист после неё', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    render(<PathPrint client={{ telegramId: '7', name: 'Анна Крылова' }} path={path} items={[]} work={new Map()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Печать' }));
    expect(h.trackEvent).toHaveBeenCalledWith('therapy_path_printed', { phases: 1 });
    expect(print).toHaveBeenCalledTimes(1);
    const sheet = document.body.querySelector('.prt-sheet');
    expect(sheet?.textContent).toContain('Путь терапии · Анна');
    expect(sheet?.textContent).not.toMatch(/Крылова|заметка/);
    fireEvent.click(screen.getByRole('button', { name: 'Печать' }));
    expect(print).toHaveBeenCalledTimes(2);
    fireEvent(window, new Event('afterprint'));
    expect(document.body.querySelector('.prt-sheet')).toBeNull();
  });
});
