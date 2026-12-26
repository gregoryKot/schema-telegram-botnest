import { describe, it, expect } from 'vitest';
import type { PathPhase, TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { PlanWorkSummary } from '../../../../../../shared/src/therapy/plan/planWork';
import { buildPathPrintSheet, printClientName } from './pathPrintModel';

const phase = (over: Partial<PathPhase>): PathPhase => ({
  id: 1, position: 0, name: 'Фаза', goal: null, weeks: 2, templatePhaseId: null,
  startedAt: null, endedAt: null, criteriaDone: [], note: null, ...over,
});
const path = (phases: PathPhase[]): TherapyPath => ({
  id: 1, startDate: '2026-01-12', templateId: null, shownToClient: false, replaceable: true, phases, createdAt: '', updatedAt: '',
});
const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1, rubric: 'custom', text: 'пункт', status: 'planned', position: 0,
  sourceAddress: null, source: null, taskId: null, phaseId: null, createdAt: '', updatedAt: '', ...over,
});
const client = { urlCode: 'aaaaaaah', name: 'Анна Крылова', clientAlias: null };

describe('buildPathPrintSheet', () => {
  it('фазы по порядку со сроком и состоянием, пункты со статусом и «работали…»; заметка фазы не попадает', () => {
    const phases = [
      phase({ id: 2, position: 1, name: 'Изменения', weeks: null }),
      phase({ id: 1, position: 0, name: 'Оценка', weeks: 4, goal: ' Понять схемы ', note: 'тайное', startedAt: '2026-01-12' }),
    ];
    const items = [
      item({ id: 10, phaseId: 1, text: 'Опросник YSQ', status: 'done', position: 1 }),
      item({ id: 11, phaseId: 1, text: 'Карта режимов', status: 'active', position: 0 }),
      item({ id: 12, phaseId: null, text: 'Без фазы', status: 'postponed' }),
    ];
    const work = new Map<number, PlanWorkSummary>([[11, { count: 3, lastDate: '2026-02-01', lastNoteId: 5 }]]);
    const sheet = buildPathPrintSheet(client, path(phases), items, work, [], '2026-02-03');

    expect(sheet.client).toBe('Анна');
    expect(sheet.start).toBe('12 января 2026 г.');
    expect(sheet.phases.map((p) => [p.title, p.term, p.state, p.goal])).toEqual([
      ['1. Оценка', '12 янв — 8 февр · 4 нед.', 'идёт', 'Понять схемы'],
      ['2. Изменения', null, 'впереди', null],
    ]);
    expect(sheet.phases[0].items).toEqual([
      { text: 'Карта режимов', status: 'в работе', work: 'работали 3 раза, последний — 1 февраля' },
      { text: 'Опросник YSQ', status: 'сделано', work: null },
    ]);
    expect(sheet.unphased).toEqual([{ text: 'Без фазы', status: 'отложено', work: null }]);
    expect(JSON.stringify(sheet)).not.toContain('тайное');
  });

  it('пустой путь — ни фаз, ни пунктов', () => {
    const sheet = buildPathPrintSheet(client, path([]), [], new Map(), [], '2026-02-03');
    expect(sheet.phases).toEqual([]);
    expect(sheet.unphased).toEqual([]);
  });
});

describe('printClientName', () => {
  it('псевдоним важнее имени, фамилия отрезается; без имени — «Клиент»', () => {
    expect(printClientName({ urlCode: 'aaaaaaab', name: 'Анна Крылова', clientAlias: 'Ира пятница' })).toBe('Ира');
    expect(printClientName({ urlCode: 'aaaaaaab', name: '  ', clientAlias: null })).toBe('Клиент');
  });
});
