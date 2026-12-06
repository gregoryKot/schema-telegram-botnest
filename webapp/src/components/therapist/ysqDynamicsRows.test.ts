import { describe, it, expect } from 'vitest';
import { buildYsqDynamics } from './ysqDynamicsRows';

const run = (id: number, day: string, scores: { id: string; avg?: number }[]) =>
  ({ id, completedAt: `${day}T10:00:00Z`, scores: scores.map(s => ({ ...s, pct5plus: 0 })) });
const top = [{ id: 'failure', name: 'Неуспешность' }];

describe('buildYsqDynamics', () => {
  it('первый и последний замер с баллом, изменение до десятых', () => {
    const hist = [run(1, '2026-10-01', [{ id: 'failure', avg: 4.6 }]), run(2, '2026-10-20', [{ id: 'failure', avg: 4.1 }]), run(3, '2026-11-05', [{ id: 'failure', avg: 3.8 }])];
    expect(buildYsqDynamics(hist, top)).toEqual([{
      id: 'failure', name: 'Неуспешность',
      first: { avg: 4.6, day: '2026-10-01' }, last: { avg: 3.8, day: '2026-11-05' }, delta: -0.8,
    }]);
  });

  it('замер без балла по схеме пропускается', () => {
    const hist = [run(1, '2026-10-01', []), run(2, '2026-10-20', [{ id: 'failure', avg: 3 }]), run(3, '2026-11-05', [{ id: 'failure', avg: 0 }])];
    expect(buildYsqDynamics(hist, top)[0]).toMatchObject({ first: null, last: { avg: 3, day: '2026-10-20' }, delta: null });
  });

  it('один замер — только последний, без изменения', () => {
    expect(buildYsqDynamics([run(1, '2026-10-01', [{ id: 'failure', avg: 2.5 }])], top)[0])
      .toMatchObject({ first: null, last: { avg: 2.5 }, delta: null });
  });

  it('нет замеров — пусто', () => {
    expect(buildYsqDynamics([], top)[0]).toMatchObject({ first: null, last: null, delta: null });
    expect(buildYsqDynamics([], [])).toEqual([]);
  });
});
