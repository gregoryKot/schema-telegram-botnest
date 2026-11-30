import { sanitizeMeta } from './analytics-meta.sanitize';
import {
  sanitizeDoneNextStepMeta,
  sanitizeHomeMeta,
  sanitizeHomeTileMeta,
} from './analytics-meta.sanitize-home';
import { sanitizeFirstTourMeta } from './analytics-meta.sanitize-first-tour';
import {
  DIARY_QUICK_TAGS,
  HOME_TILES,
} from '../analytics/home-events.constants';

describe('home_tile: санитизация meta', () => {
  it.each(HOME_TILES)(
    'плитка %s проходит, лишние поля отбрасываются',
    (tile) => {
      expect(sanitizeHomeTileMeta({ tile, text: 'мой дневник' })).toEqual({
        tile,
      });
      expect(sanitizeMeta('home_tile', { tile, extra: 1 })).toEqual({ tile });
    },
  );

  it('неизвестная плитка, не строка и пустая meta отбрасываются целиком', () => {
    expect(sanitizeMeta('home_tile', { tile: 'secret' })).toBeUndefined();
    expect(sanitizeMeta('home_tile', { tile: 1 })).toBeUndefined();
    expect(sanitizeMeta('home_tile', {})).toBeUndefined();
    expect(sanitizeMeta('home_tile', undefined)).toBeUndefined();
  });
});

describe('tracker_skip: санитизация meta', () => {
  it('любая присланная meta отбрасывается до пустого объекта', () => {
    expect(sanitizeMeta('tracker_skip', { text: 'мой дневник', x: 1 })).toEqual(
      {},
    );
    expect(sanitizeMeta('tracker_skip', {})).toEqual({});
  });

  it('без meta остаётся без meta', () => {
    expect(sanitizeMeta('tracker_skip', undefined)).toBeUndefined();
  });
});

describe('diary_quick_save: санитизация meta', () => {
  it.each(DIARY_QUICK_TAGS)(
    'тег %s проходит, detailed — только булев true',
    (tag) => {
      expect(
        sanitizeMeta('diary_quick_save', {
          tag,
          detailed: true,
          text: 'дневник',
        }),
      ).toEqual({ tag, detailed: true });
      expect(
        sanitizeMeta('diary_quick_save', { tag, detailed: 'yes' }),
      ).toEqual({
        tag,
        detailed: false,
      });
      expect(sanitizeMeta('diary_quick_save', { tag })).toEqual({
        tag,
        detailed: false,
      });
    },
  );

  it('неизвестный тег, не строка и пустая meta отбрасываются целиком', () => {
    expect(
      sanitizeMeta('diary_quick_save', { tag: 'secret', detailed: true }),
    ).toBeUndefined();
    expect(sanitizeMeta('diary_quick_save', { tag: 1 })).toBeUndefined();
    expect(sanitizeMeta('diary_quick_save', {})).toBeUndefined();
    expect(sanitizeMeta('diary_quick_save', undefined)).toBeUndefined();
  });
});

describe('sanitizeDoneNextStepMeta', () => {
  it('пропускает известную пару и режет лишние поля', () => {
    expect(
      sanitizeDoneNextStepMeta({ from: 'tracker', to: 'case', text: 'x' }),
    ).toEqual({ from: 'tracker', to: 'case' });
  });

  it('отвергает неизвестные значения, пустое и не строки', () => {
    expect(
      sanitizeDoneNextStepMeta({ from: 'home', to: 'case' }),
    ).toBeUndefined();
    expect(
      sanitizeDoneNextStepMeta({ from: 'diary', to: 'zzz' }),
    ).toBeUndefined();
    expect(sanitizeDoneNextStepMeta({ from: 'diary' })).toBeUndefined();
    expect(sanitizeDoneNextStepMeta({})).toBeUndefined();
    expect(sanitizeDoneNextStepMeta({ from: 1, to: 2 })).toBeUndefined();
  });

  it('sanitizeHomeMeta маршрутизирует событие', () => {
    expect(
      sanitizeHomeMeta('done_next_step', { from: 'diary', to: 'mode' }),
    ).toEqual({ from: 'diary', to: 'mode' });
  });
});

describe('sanitizeFirstTourMeta — подсказка первого входа', () => {
  it('пропускает только action, step и булев auto', () => {
    expect(
      sanitizeFirstTourMeta({ action: 'skip', step: 2, auto: true, text: 'x' }),
    ).toEqual({ action: 'skip', step: 2, auto: true });
    expect(sanitizeFirstTourMeta({ action: 'done', step: 4 })).toEqual({
      action: 'done',
      step: 4,
      auto: false,
    });
  });

  it('чужое действие или шаг вне 1..4 — meta отбрасывается', () => {
    expect(sanitizeFirstTourMeta({ action: 'hack', step: 1 })).toBeUndefined();
    expect(sanitizeFirstTourMeta({ action: 'skip', step: 0 })).toBeUndefined();
    expect(sanitizeFirstTourMeta({ action: 'skip', step: 5 })).toBeUndefined();
    expect(
      sanitizeFirstTourMeta({ action: 'skip', step: 1.5 }),
    ).toBeUndefined();
    expect(
      sanitizeFirstTourMeta({ action: 'skip', step: '1' }),
    ).toBeUndefined();
  });

  it('sanitizeMeta ведёт first_tour сюда', () => {
    expect(
      sanitizeMeta('first_tour', { action: 'shown', step: 1, auto: true }),
    ).toEqual({
      action: 'shown',
      step: 1,
      auto: true,
    });
  });
});
