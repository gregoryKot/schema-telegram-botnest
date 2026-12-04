import { describe, it, expect } from 'vitest';
import type { PathPhase, TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { pathSince, pathWeekText, phaseFoldSub, phaseLeafMeta, phaseTrackOrder } from './pathHeadText';
import { buildPathView } from './pathView';

const phase = (over: Partial<PathPhase>): PathPhase => ({
  id: 1, position: 0, name: 'Фаза', goal: null, weeks: 2, templatePhaseId: null,
  startedAt: null, endedAt: null, criteriaDone: [], note: null, ...over,
});
const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1, clientId: '7', rubric: 'custom', text: 'пункт', status: 'planned', position: 0,
  sourceAddress: null, source: null, taskId: null, phaseId: null, createdAt: '', updatedAt: '', ...over,
});
const path = (phases: PathPhase[]): TherapyPath => ({
  id: 1, clientId: '7', startDate: '2026-09-01', templateId: null, phases, createdAt: '', updatedAt: '',
});

describe('статус пути', () => {
  it('старт и неделя из срока пути', () => {
    expect(pathSince('2026-09-01')).toBe('Путь с 1 сент');
    const ph = [phase({ weeks: 4 }), phase({ weeks: 12 }), phase({ weeks: 24 })];
    expect(pathWeekText('2026-09-01', ph, '2026-09-01')).toBe('1-я неделя из 40');
    expect(pathWeekText('2026-09-01', ph, '2026-12-04')).toBe('14-я неделя из 40');
  });

  it('до старта — ничего; у фазы нет срока или срок прошёл — неделя без «из»', () => {
    expect(pathWeekText('2026-09-01', [phase({ weeks: 4 })], '2026-08-31')).toBeNull();
    expect(pathWeekText('2026-09-01', [phase({ weeks: 4 }), phase({ weeks: null })], '2026-09-20')).toBe('3-я неделя');
    expect(pathWeekText('2026-09-01', [phase({ weeks: 1 })], '2026-09-20')).toBe('3-я неделя');
  });
});

describe('подписи фаз', () => {
  const phases = [
    phase({ id: 1, position: 0, weeks: 4, startedAt: '2026-09-01', endedAt: '2026-09-29' }),
    phase({ id: 2, position: 1, weeks: 12, startedAt: '2026-09-29' }),
    phase({ id: 3, position: 2, weeks: 24 }),
  ];
  const items = [
    item({ id: 1, phaseId: 1, status: 'done' }), item({ id: 2, phaseId: 1, status: 'done' }),
    item({ id: 3, phaseId: 2, status: 'active' }), item({ id: 4, phaseId: 3 }),
  ];
  const rows = buildPathView(path(phases), items, [], '2026-12-04').rows;

  it('лист текущей: срок, даты, сделано', () => {
    expect(phaseLeafMeta(rows[1])).toBe('12 нед. · 29 сент — 21 дек · сделано 0 из 1');
  });

  it('свёрнутые: пройденная — даты и счёт, впереди — старт, срок и число пунктов', () => {
    expect(phaseFoldSub(rows[0])).toBe('пройдена · 1 сент — 28 сент · 2 из 2');
    expect(phaseFoldSub(rows[2])).toBe('с 22 дек · 24 нед. · 1 пункт');
  });

  it('порядок ленты: текущая первой, остальные по порядку', () => {
    expect(phaseTrackOrder(rows).map((r) => r.phase.id)).toEqual([2, 1, 3]);
    const idle = buildPathView(path([phase({ id: 1 }), phase({ id: 2, position: 1 })]), [], [], '2026-12-04').rows;
    expect(phaseTrackOrder(idle).map((r) => r.phase.id)).toEqual([1, 2]);
  });

  it('пустая фаза без срока — пустая подпись', () => {
    const bare = buildPathView(path([phase({ weeks: null })]), [], [], '2026-12-04').rows[0];
    expect(phaseFoldSub(bare)).toBe('');
    expect(phaseLeafMeta(bare)).toBe('');
  });
});
