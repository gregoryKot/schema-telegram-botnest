import { describe, it, expect } from 'vitest';
import type { PathPhase, TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { buildPathView, formatPhaseRange, movePhaseIds, needsAsk, parseWeeks, shiftedWeeks, suggestPhaseId, toggleCriterion } from './pathView';

const templates = buildPathTemplates((ty) => ty);
const phase = (over: Partial<PathPhase>): PathPhase => ({
  id: 1, position: 0, name: 'Фаза', goal: null, weeks: 2, templatePhaseId: null,
  startedAt: null, endedAt: null, criteriaDone: [], note: null, ...over,
});
const path = (phases: PathPhase[], templateId: string | null = 'general'): TherapyPath => ({
  id: 1, startDate: '2026-01-12', templateId, shownToClient: false, replaceable: true, phases, createdAt: '', updatedAt: '',
});
const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1, rubric: 'custom', text: 'пункт', status: 'planned', position: 0,
  sourceAddress: null, source: null, taskId: null, phaseId: null, createdAt: '', updatedAt: '', ...over,
});

describe('buildPathView', () => {
  const phases = [
    phase({ id: 1, position: 0, weeks: 4, templatePhaseId: 'assessment', startedAt: '2026-01-12', endedAt: '2026-02-09', criteriaDone: [0, 1, 7] }),
    phase({ id: 2, position: 1, weeks: 3, startedAt: '2026-02-09' }),
    phase({ id: 3, position: 2, weeks: 2 }),
  ];

  it('даты идут подряд от старта; текущая — начатая и не законченная, у неё «Завершить и перейти»', () => {
    const v = buildPathView(path(phases), [], templates);
    expect(v.rows.map((r) => r.dates?.start)).toEqual(['2026-01-12', '2026-02-09', '2026-03-02']);
    expect(v.rows.map((r) => [r.current, r.done, r.action])).toEqual([[false, true, 'reopen'], [true, false, 'advance'], [false, false, null]]);
    expect(v.openIndex).toBe(1);
    // фаза шаблона: критерии за пределами списка не считаются
    expect(v.rows[0].tpl?.id).toBe('assessment');
    expect(v.rows[0].criteriaDone).toBe(2);
    expect(v.rows[1].tpl).toBeNull();
  });

  it('текущей нет — «Начать фазу» у следующей, раскрыта первая не законченная; у последней текущей — «Завершить фазу»', () => {
    const idle = buildPathView(path([phases[0], phase({ id: 2, position: 1 })]), [], templates);
    expect(idle.rows.map((r) => r.action)).toEqual(['reopen', 'start']);
    expect(idle.openIndex).toBe(1);
    const last = buildPathView(path([phases[0], phase({ id: 2, position: 1, startedAt: '2026-02-09' })]), [], templates);
    expect(last.rows[1].action).toBe('finish');
  });

  it('двигаются только фазы впереди; идущая перед пройденной (старая перестановка) — возвращается за неё', () => {
    const four = [...phases, phase({ id: 4, position: 3 })];
    const moves = (ps: PathPhase[]) => buildPathView(path(ps), [], templates).rows.map((r) => [r.canUp, r.canDown]);
    expect(moves(four)).toEqual([[false, false], [false, false], [false, true], [true, false]]);
    expect(moves([{ ...phases[1], position: 0 }, { ...phases[0], position: 1 }])).toEqual([[false, true], [true, false]]);
  });

  it('вопрос: переход — при неотмеченных критериях, возврат — если сотрётся не сегодняшнее начало идущей', () => {
    const rows = buildPathView(path(phases), [], templates).rows;
    expect(rows[1].openCriteria).toEqual([]); // своя фаза без критериев
    expect(needsAsk(rows[1], '2026-02-20')).toBe(false);
    expect(needsAsk(rows[0], '2026-02-20')).toBe(true);
    expect(needsAsk(rows[0], '2026-02-09')).toBe(false);
    const open = buildPathView(path([phase({ templatePhaseId: 'assessment', startedAt: '2026-01-12', criteriaDone: [0] })]), [], templates).rows[0];
    expect(open.openCriteria).toHaveLength(open.tpl!.transition.length - 1);
    expect(needsAsk(open, '2026-02-20')).toBe(true);
  });

  it('пункты — по фазам и по position; без фазы и с чужой фазой — в «Без фазы»; прогресс — только у фазы с пунктами', () => {
    const items = [
      item({ id: 1, phaseId: 2, position: 3, status: 'done' }),
      item({ id: 2, phaseId: 2, position: 1 }),
      item({ id: 3, phaseId: null }),
      item({ id: 4, phaseId: 99 }),
    ];
    const v = buildPathView(path(phases), items, templates);
    expect(v.rows[1].items.map((i) => i.id)).toEqual([2, 1]);
    expect(v.rows[1].progress).toMatchObject({ done: 1, total: 2 });
    expect(v.rows[0].progress).toBeNull();
    expect(v.unphased.map((i) => i.id)).toEqual([3, 4]);
  });
});

describe('formatPhaseRange', () => {
  it('последний день — накануне следующей фазы; через год — год у конца', () => {
    expect(formatPhaseRange({ start: '2026-01-12', end: '2026-02-10' })).toBe('12 янв — 9 февр');
    expect(formatPhaseRange({ start: '2026-12-25', end: '2026-12-25' })).toBe('25 дек'); // начали и закончили одним днём
    expect(formatPhaseRange({ start: '2026-12-21', end: '2027-01-11' })).toBe('21 дек — 10 янв 2027');
  });
});

it('toggleCriterion: отметка добавляется по порядку и снимается', () => {
  expect(toggleCriterion([2], 0)).toEqual([0, 2]);
  expect(toggleCriterion([0, 2], 2)).toEqual([0]);
});

it('movePhaseIds: сосед по position меняется местами; на краю — null', () => {
  const ps = [{ id: 5, position: 1 }, { id: 4, position: 0 }, { id: 6, position: 2 }];
  expect(movePhaseIds(ps, 5, 1)).toEqual([4, 6, 5]);
  expect(movePhaseIds(ps, 4, -1)).toBeNull();
});

it('parseWeeks: целые недели 1..260, прочее — null', () => {
  expect(['3', '0', '2.5', '261', ''].map(parseWeeks)).toEqual([3, null, null, null, null]);
});

describe('расхождение с планом', () => {
  const phases = [
    phase({ id: 1, position: 0, weeks: 4, startedAt: '2026-01-12', endedAt: '2026-02-09' }),
    phase({ id: 2, position: 1, weeks: 3, startedAt: '2026-02-09' }),
  ];
  it('у текущей фазы — недели после планового конца и новый срок; идём по плану — null', () => {
    const late = buildPathView(path(phases), [], templates, '2026-03-23');
    expect(late.rows.map((r) => r.overdue)).toEqual([null, { weeks: 3, shiftTo: 6 }]);
    expect(buildPathView(path(phases), [], templates, '2026-03-05').rows[1].overdue).toBeNull();
  });
  it('новый срок упирается в потолок, а растить некуда — null', () => {
    expect(shiftedWeeks(3, 6)).toBe(6);
    expect(shiftedWeeks(3, 9999)).toBe(260);
    expect(shiftedWeeks(260, 9999)).toBeNull();
  });
});

describe('suggestPhaseId', () => {
  const general = templates.find((t) => t.id === 'general')!;
  const phases = [
    phase({ id: 10, position: 0, templatePhaseId: 'assessment', startedAt: '2026-01-12', endedAt: '2026-02-09' }),
    phase({ id: 11, position: 1, templatePhaseId: 'bonding', startedAt: '2026-02-09' }),
  ];
  it('адрес из рекомендованного фазы шаблона — эта фаза клиента', () => {
    expect(suggestPhaseId(path(phases), general, 'technique:mode_map/summary')).toBe(10);
    expect(suggestPhaseId(path(phases), general, 'technique:mode_map/steps')).toBe(10);
  });
  it('адрес не найден — текущая фаза; текущей нет — null', () => {
    expect(suggestPhaseId(path(phases), general, 'mode:unknown/goal')).toBe(11);
    expect(suggestPhaseId(path(phases), null, 'technique:mode_map/summary')).toBe(11);
    expect(suggestPhaseId(path([phase({ id: 10 })]), general, undefined)).toBeNull();
  });
  it('адреса нет в шаблоне — фаза по связям записи; при равенстве — текущая', () => {
    const three = [...phases, phase({ id: 12, position: 2, templatePhaseId: 'change' })];
    expect(suggestPhaseId(path(three), general, 'mode:x/goal', new Map([['healing', 3], ['safety', 1]]))).toBe(12);
    expect(suggestPhaseId(path(three), general, 'mode:x/goal', new Map([['safety', 2]]))).toBe(11);
    expect(suggestPhaseId(path(three), general, 'mode:x/goal', new Map([['assessment', 1], ['managing', 1]]))).toBe(12);
    expect(suggestPhaseId(path(three), general, 'mode:x/goal', new Map([['assessment', 1], ['safety', 1]]))).toBe(11);
  });
});

