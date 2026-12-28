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

  it('«прикрывает» только у копинга: у Критика связи с ребёнком нет', () => {
    for (const critic of ['punitive_critic', 'demanding_critic']) {
      const f = buildMapFocus(map([critic, 'lonely_child']), []);
      expect(f.covered).toBeNull();
    }
  });

  it('гиперкомпенсацию не поддерживают, но ребёнка за ней показывают', () => {
    for (const id of ['predator', 'bully_attack', 'manipulative']) {
      const f = buildMapFocus(map([id, 'lonely_child']), []);
      expect(mapSupportLine(f, ty)).toBe('Сейчас поддержка нужна тебе.');
      expect(f.covered?.modeId).toBe('lonely_child');
    }
  });

  it('кризисная фраза не встаёт поддержкой и не считается ответом', () => {
    const supporter = (...warmWords: string[]) =>
      buildMapFocus(map([], { warmWords }), []).supporter;
    expect(supporter('Я хочу умереть', 'Дышу')).toEqual({
      phrase: '«Дышу»',
      count: 1,
    });
    expect(supporter('Я хочу умереть')).toBeNull();
  });

  it('счёт ответов — серверный, без кризисных из загруженных', () => {
    const words = map([], { warmWords: ['Я хочу умереть', 'Дышу'] });
    expect(buildMapFocus(words, [], 45).supporter?.count).toBe(44);
    expect(buildMapFocus(words, [], 0).supporter?.count).toBe(1);
  });

  it('потребность для ответа — из самой свежей записи вышедшей части', () => {
    const f = buildMapFocus(map([SOOTHER]), [
      need('lonely_child', 'автономия'),
      need(SOOTHER, 'своими словами'),
      need(SOOTHER, 'Спонтанность'),
      need(SOOTHER, 'привязанность'),
    ]);
    expect(f.needId).toBe('play');
    expect(buildMapFocus(map([SOOTHER]), []).needId).toBeNull();
  });

  it('разборы только со здоровыми частями — вперёд никто, но записи есть', () => {
    const f = buildMapFocus(map(['happy_child']), []);
    expect(f.forward).toBeNull();
    expect(f.hasEntries).toBe(true);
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
