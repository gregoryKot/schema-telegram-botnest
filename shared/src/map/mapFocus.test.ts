import { describe, it, expect } from 'vitest';
import { buildMapFocus, mapSupportLine } from './mapFocus';
import type { MapInput } from './mapVm';

const ty = (a: string) => a;
const map = (modeIds: string[], over: Partial<MapInput> = {}): MapInput => ({
  cases: modeIds.map((modeId, i) => ({ modeId, at: `2026-09-0${i + 1}` })),
  notes: [],
  warmWords: [],
  ysqDone: false,
  today: '2026-09-10',
  ...over,
});
const need = (modeId: string, actualNeed: string) => ({ modeId, actualNeed });
const SOOTHER = 'detached_self_soother';

describe('buildMapFocus', () => {
  it('вперёд выходит копинг, детский режим — тот, кого прикрывают', () => {
    const f = buildMapFocus(
      map(['lonely_child', 'lonely_child', 'lonely_child', SOOTHER]),
      [],
    );
    expect(f.forward).toMatchObject({ modeId: SOOTHER, kind: 'part' });
    expect(f.covered).toMatchObject({ modeId: 'lonely_child', count: 3 });
    expect(mapSupportLine(f, ty)).toBe('Самоутешителю нужна поддержка.');
  });

  it('Здоровый Взрослый не «выходит вперёд»; карточка без разбора не считается', () => {
    const notes = [{ modeId: SOOTHER, hasCard: true }];
    const f = buildMapFocus(map(['healthy_adult'], { notes }), []);
    expect(f.forward).toBeNull();
  });

  it('критикам поддержку не предлагают — она нужна человеку', () => {
    const kinds = { punitive_critic: 'punitive', demanding_critic: 'critic' };
    for (const [id, kind] of Object.entries(kinds)) {
      const f = buildMapFocus(map([id]), []);
      expect(f.forward?.kind).toBe(kind);
      expect(mapSupportLine(f, ty)).toBe('Сейчас поддержка нужна тебе.');
    }
  });

  it('своё имя части не склоняется и не подменяется коротким', () => {
    const f = buildMapFocus(
      map([SOOTHER, SOOTHER], {
        notes: [{ modeId: SOOTHER, alias: 'Нора', hasCard: false }],
      }),
      [need(SOOTHER, 'Привязанность'), need(SOOTHER, 'привязанность ')],
    );
    expect(mapSupportLine(f, ty)).toBe('Этой части нужна поддержка.');
    expect(f.pattern).toBe(
      'Нора выходит чаще всего, когда не хватает привязанности.',
    );
  });

  it('фраза о повторе — только из двух записей одной потребности без ничьей', () => {
    const cases = map([SOOTHER, SOOTHER, SOOTHER, SOOTHER]);
    const pattern = (...needs: string[]) =>
      buildMapFocus(
        cases,
        needs.map((n) => need(SOOTHER, n)),
      ).pattern;
    const [a, b] = ['Привязанность', 'Автономия'];
    expect(pattern(a, 'тепла')).toBeNull();
    expect(pattern(a, a, b, b)).toBeNull();
    expect(pattern(a, a, b)).toBe(
      'Самоутешитель выходит чаще всего, когда не хватает привязанности.',
    );
  });
});
