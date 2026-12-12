// Тест решения amvera-nudge.mjs: смок прода повторяет push-вебхук Amvera,
// когда образ отстал (инцидент 2026-12-09), но не чаще раза в 3 часа.
import { runGate } from './gate-sandbox';

const run = (args: string[]) => runGate('amvera-nudge.mjs', {}, { args });

describe('amvera-nudge.mjs', () => {
  it('HEAD — обычная выкатка: сигнал нужен', () => {
    const res = run([
      '--head-subject=Выкатка main 1dfd813',
      '--head-at=2026-12-09T20:58:52Z',
      '--now=2026-12-10T10:00:00Z',
    ]);
    expect(res.status).toBe(0);
    expect(res.stdout.trim()).toBe('nudge');
  });

  it('прошлый сигнал час назад: пропуск', () => {
    const res = run([
      '--head-subject=Повторный сигнал Amvera: выкатка main 1dfd813',
      '--head-at=2026-12-10T09:00:00Z',
      '--now=2026-12-10T10:00:00Z',
    ]);
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('skip');
  });

  it('прошлый сигнал 4 часа назад и сборки нет: сигнал повторяется', () => {
    const res = run([
      '--head-subject=Повторный сигнал Amvera: выкатка main 1dfd813',
      '--head-at=2026-12-10T06:00:00Z',
      '--now=2026-12-10T10:00:00Z',
    ]);
    expect(res.stdout.trim()).toBe('nudge');
  });

  it('битое время: exit 1, пуша нет', () => {
    const res = run([
      '--head-subject=x',
      '--head-at=',
      '--now=2026-12-10T10:00:00Z',
    ]);
    expect(res.status).toBe(1);
    expect(res.stdout).not.toContain('nudge');
  });
});
