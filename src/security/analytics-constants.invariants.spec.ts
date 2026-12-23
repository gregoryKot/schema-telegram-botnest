// Трипваер (правило №8): у кого есть константа *_EVENT, тот шлётся ей, а не литералом,
// и у каждой константы есть отправка из прод-кода — иначе имя и константа расходятся молча.
import { join } from 'path';
import { ANALYTICS_EVENTS } from '../analytics/analytics.constants';
import {
  constantProblems,
  eventConstants,
  readFrontSources,
  sentEvents,
} from '../test-support/front-events';

const files = readFrontSources(join(__dirname, '..', '..'));
const decl = "export const A_EVENT = 'a_open';\n";

describe('разбор: образцы обоих исходов', () => {
  it('отправка константой — чисто', () => {
    expect(
      constantProblems({
        'c.ts': decl + "export const B_EVENTS = { x: 'b_x' } as const;",
        'u.ts': 'api.trackEvent(A_EVENT); track(B_EVENTS.x, { n: 1 });',
      }),
    ).toEqual({ literal: [], unused: [], unresolved: [] });
  });

  it('литерал при живой константе краснит, комментарий отправкой не считается', () => {
    expect(
      constantProblems({
        'c.ts': decl,
        'u.ts': "api.trackPublicEvent('a_open');\n// trackEvent(A_EVENT)",
      }),
    ).toEqual({
      literal: ['u.ts: a_open'],
      unused: ['A_EVENT'],
      unresolved: [],
    });
  });

  it('литерал без константы и DOM-событие не трогаются', () => {
    expect(
      constantProblems({
        'c.ts': "export const C_EVENT = 'tasks-changed';",
        'u.ts': "trackEvent('other');",
      }),
    ).toEqual({ literal: [], unused: [], unresolved: [] });
  });
});

describe('разбор: не-snake имя не проходит молча', () => {
  it('литерал не snake_case в trackEvent виден сверке allow-list', () => {
    expect(
      sentEvents({ 'u.ts': "api.trackEvent('homeTile');" }).map((e) => e.name),
    ).toEqual(['homeTile']);
  });

  it.each([
    "export const D_EVENT = 'homeTile';",
    "export const D_EVENT: string = 'd_open';",
  ])('неразобранная константа — нарушение: %s', (source) => {
    expect(
      constantProblems({ 'c.ts': source, 'u.ts': 'trackEvent(D_EVENT);' })
        .unresolved,
    ).toEqual(['u.ts: D_EVENT']);
  });
});

describe('трипваер: константы событий фронта (правило №8)', () => {
  const constants = [...eventConstants(files)];

  it('разбор живой — констант не меньше 60', () => {
    expect(constants.length).toBeGreaterThanOrEqual(60);
  });

  it.each(constants)('%s = "%s" есть в ANALYTICS_EVENTS', (_, name) => {
    expect(ANALYTICS_EVENTS).toContain(name);
  });

  it('прод не шлёт литералом имя, у которого есть константа', () => {
    expect(constantProblems(files).literal).toEqual([]);
  });

  it('каждая отправленная константа разобрана', () => {
    expect(constantProblems(files).unresolved).toEqual([]);
  });

  it('у каждой константы есть отправка из прод-кода', () => {
    expect(constantProblems(files).unused).toEqual([]);
  });
});
