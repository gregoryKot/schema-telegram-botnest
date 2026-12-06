import { describe, it, expect } from 'vitest';
import type { PathPhase, TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { pathSince, pathWeekText, phaseSheetSub, phaseStatusWord } from './pathHeadText';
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
  id: 1, clientId: '7', startDate: '2026-09-01', templateId: null, shownToClient: false, phases, createdAt: '', updatedAt: '',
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

  it('подпись листа: пройденная — даты и счёт, текущая — «до», впереди — старт, срок и число пунктов', () => {
    expect(phaseSheetSub(rows[0])).toBe('1 сент — 28 сент · сделано 2 из 2');
    expect(phaseSheetSub(rows[1])).toBe('до 21 дек · сделано 0 из 1');
    expect(phaseSheetSub(rows[2])).toBe('с 22 дек · 24 нед. · 1 пункт');
  });

  it('слово статуса', () => {
    expect(rows.map(phaseStatusWord)).toEqual(['пройдена', 'идёт сейчас', 'впереди']);
  });

  it('фаза без срока и пунктов — пустая подпись', () => {
    const bare = buildPathView(path([phase({ weeks: null })]), [], [], '2026-12-04').rows[0];
    expect(phaseSheetSub(bare)).toBe('');
  });
});
