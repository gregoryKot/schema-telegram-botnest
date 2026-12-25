import { describe, it, expect } from 'vitest';
import type { TherapyPath } from '../../../../shared/src/therapy/path/pathModel';
import { indexShiftText, overviewPath, overviewRecall, RECALL_MODES, sessionPlanTitle } from './overviewRecallModel';

const today = '2026-12-03'; // четверг

describe('overviewRecall', () => {
  const link = (modeId: string, manifest: string) => ({ modeId, alias: '', schemaIds: [], needIds: [], origin: '', manifest, strategy: '' });
  it('пусто — ни режимов, ни схем', () => expect(overviewRecall(null, {})).toEqual({ modes: [], schemas: [], more: '' }));
  it('здоровые режимы не входят; описанные словами — первыми', () => {
    const r = overviewRecall({ modeIds: ['healthy_adult', 'vulnerable_child', 'punitive_critic'], modeLinks: [link('punitive_critic', 'стыдит за ошибки')] }, {});
    expect(r.modes.map((m) => [m.id, m.text])).toEqual([['punitive_critic', 'стыдит за ошибки'], ['vulnerable_child', '']]);
  });
  it('лишнее не теряется молча: не поместившиеся считаются', () => {
    const ids = ['vulnerable_child', 'angry_child', 'impulsive_child', 'punitive_critic', 'demanding_critic', 'detached_protector'];
    const r = overviewRecall(null, { modeIds: ids });
    expect(r.modes).toHaveLength(RECALL_MODES);
    expect(r.more).toBe('ещё 2 режима');
    const schemaIds = ['abandonment', 'mistrust_abuse', 'emotional_deprivation', 'defectiveness', 'social_isolation', 'dependence', 'unrelenting_standards'];
    expect(overviewRecall(null, { modeIds: ids.slice(0, 5), schemaIds }).more).toMatch(/^ещё 1 режим/);
  });
});

describe('sessionPlanTitle', () => {
  it('встреча сегодня (датой или днём недели) — «Сегодня на сессии», иначе — «На следующую сессию»', () => {
    expect(sessionPlanTitle({ nextSession: today }, today)).toBe('Сегодня на сессии');
    expect(sessionPlanTitle({ nextSession: null, meetingDays: [4] }, today)).toBe('Сегодня на сессии');
    expect(sessionPlanTitle({ nextSession: '2026-12-05' }, today)).toBe('На следующую сессию');
    expect(sessionPlanTitle({ nextSession: null, meetingDays: [] }, today)).toBe('На следующую сессию');
  });
});

describe('overviewPath', () => {
  const ph = (name: string, weeks: number | null, startedAt: string | null, endedAt: string | null = null) => ({ name, weeks, startedAt, endedAt }) as TherapyPath['phases'][number];
  const pathOf = (startDate: string, phases: TherapyPath['phases']) => ({ startDate, phases }) as TherapyPath;
  it('идёт вторая фаза — её название, ниже номер и неделя из срока пути', () => {
    const p = pathOf('2026-09-01', [ph('Знакомство', 8, '2026-09-01', '2026-10-27'), ph('Работа с режимами', 32, '2026-10-27')]);
    expect(overviewPath(p, '2026-12-01')).toEqual({ title: 'Работа с режимами', sub: 'Фаза 2 · 14-я неделя из 40' });
  });
  it('у фазы нет названия — номер; ни одна не идёт — только неделя', () => {
    expect(overviewPath(pathOf('2026-11-24', [ph('', null, '2026-11-24')]), '2026-12-01')).toEqual({ title: 'Фаза 1', sub: '2-я неделя' });
    expect(overviewPath(pathOf('2026-11-24', [ph('Знакомство', null, null)]), '2026-12-01')).toEqual({ title: '2-я неделя' });
  });
  it('пути нет, грузится или старт впереди — null', () => {
    for (const p of [null, undefined, pathOf('2026-12-10', [])]) expect(overviewPath(p, '2026-12-01')).toBeNull();
  });
});

describe('indexShiftText', () => {
  const title = (from: number, to: number) => indexShiftText({ from, to, fromDay: '2026-11-20', toDay: today }).title;
  it('направление словом, сдвиг меньше половины балла — «почти тот же»', () => {
    expect(title(3.8, 6.6)).toBe('Индекс дня стал выше: 3,8 → 6,6');
    expect(title(6.6, 3.8)).toBe('Индекс дня стал ниже: 6,6 → 3,8');
    expect(title(6, 6.4)).toBe('Индекс дня почти тот же: 6,0 → 6,4');
  });
  it('ниже — что это за число и за какие дни', () => {
    expect(indexShiftText({ from: 4, to: 7, fromDay: '2026-11-20', toDay: today }).sub).toMatch(/^средняя оценка пяти потребностей, из 10 · 20 ноя.* → 3 дек/);
  });
});
