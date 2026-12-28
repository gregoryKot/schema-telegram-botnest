// Кнопки уведомлений ведут туда, о чём говорят: итоги недели и разбор.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { openLaunch } from './openLaunch';
import { api } from '../../api';

vi.mock('../../api', () => ({ api: { trackEvent: vi.fn() } }));

const overlays = () => ({ openWeek: vi.fn(), openCase: vi.fn() });
const launch = (kind: 'week' | 'case', ov: ReturnType<typeof overlays>) => openLaunch({ kind }, ov as never);

beforeEach(() => vi.clearAllMocks());

describe('openLaunch', () => {
  it('week — история на вкладке «Неделя», событие «из уведомления»', () => {
    const ov = overlays();
    launch('week', ov);
    expect(ov.openWeek).toHaveBeenCalledTimes(1);
    expect(api.trackEvent).toHaveBeenCalledWith('done_next_step', { from: 'notice', to: 'week' });
  });

  it('case — «Что случилось» без потребности', () => {
    const ov = overlays();
    launch('case', ov);
    expect(ov.openCase).toHaveBeenCalledWith();
    expect(api.trackEvent).toHaveBeenCalledWith('done_next_step', { from: 'notice', to: 'case' });
  });
});
