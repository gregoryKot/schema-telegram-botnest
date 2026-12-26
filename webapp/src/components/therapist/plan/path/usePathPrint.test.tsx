// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { usePathPrint } from './usePathPrint';

const h = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock('../../../../api', () => ({ api: h }));

const path: TherapyPath = {
  id: 1, startDate: '2026-01-12', templateId: null, shownToClient: false, replaceable: true, createdAt: '', updatedAt: '',
  phases: [{ id: 1, position: 0, name: 'Оценка', goal: null, weeks: 4, templatePhaseId: null, startedAt: null, endedAt: null, criteriaDone: [], note: 'заметка' }],
};

function PathPrint(props: Parameters<typeof usePathPrint>[0]) {
  const { print, node } = usePathPrint(props);
  return <><button type="button" onClick={print}>Печать</button>{node}</>;
}

describe('PathPrint', () => {
  it('«Печать» шлёт событие, рисует лист в body, зовёт печать (повторно — без afterprint) и убирает лист после неё', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    render(<PathPrint client={{ urlCode: 'aaaaaaah', name: 'Анна Крылова' }} path={path} items={[]} work={new Map()} />);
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
