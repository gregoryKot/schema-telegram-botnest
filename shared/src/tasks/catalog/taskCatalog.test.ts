import { describe, it, expect } from 'vitest';
import {
  buildTaskCatalog,
  collectTaskCatalog,
  customTaskText,
  searchTaskCatalog,
} from './taskCatalog';
import { catalogTaskSources } from './catalogSources';
import * as guide from '../../schemaTherapy/guide';
import { TASK_TEXT_MAX } from '../../limits/textLimits';

const tr = (ty: string) => ty;
const custom = (title: string, text = 'что делать') => ({
  kind: 'custom' as const,
  title,
  text,
});

describe('collectTaskCatalog', () => {
  const catalog = collectTaskCatalog(
    [
      {
        modeId: 'm1',
        betweenSessions: [
          custom('Письмо Критику', 'первый текст'),
          { kind: 'task', type: 'safe_place', title: 'Безопасное место' },
        ],
      },
      {
        modeId: 'm2',
        betweenSessions: [custom('письмо  критику!', 'второй текст')],
      },
    ],
    [
      {
        schemaId: 's1',
        betweenSessions: [custom('Письмо критику'), custom('Ещё одно')],
      },
      { schemaId: 's2', betweenSessions: [custom('Еще одно')] },
    ],
  );

  it('повторы по названию склеиваются, упражнения с экраном не попадают', () => {
    expect(catalog.map((t) => t.title)).toEqual(['Письмо Критику', 'Ещё одно']);
    expect(catalog[0].why).toBe('');
    expect(catalog[0].id).toBe('письмо-критику');
  });

  it('разные тексты одного названия — варианты; где стоит каждый, выводится из данных; группа — по ним', () => {
    expect(catalog[0].group).toBe('modes');
    expect(catalog[0].variants).toEqual([
      { text: 'первый текст', forModes: ['m1'], forSchemas: [] },
      { text: 'второй текст', forModes: ['m2'], forSchemas: [] },
      { text: 'что делать', forModes: [], forSchemas: ['s1'] },
    ]);
    expect(catalog[1].group).toBe('schemas');
    expect(catalog[1].variants).toEqual([
      { text: 'что делать', forModes: [], forSchemas: ['s1', 's2'] },
    ]);
  });

  it('поиск по названию без регистра и «ё», пустые группы пропадают', () => {
    expect(
      searchTaskCatalog(catalog, 'ЕЩЕ').map((g) => [g.title, g.items.length]),
    ).toEqual([['При схемах', 1]]);
    expect(searchTaskCatalog(catalog, '').map((g) => g.id)).toEqual([
      'modes',
      'schemas',
    ]);
    expect(searchTaskCatalog(catalog, 'нет такого')).toEqual([]);
  });
});

describe('buildTaskCatalog на данных справочника', () => {
  const catalog = buildTaskCatalog(guide, tr);

  it('id уникальны, у каждой записи есть «когда давать», текст задания влезает в лимит', () => {
    expect(catalog.length).toBeGreaterThan(0);
    expect(new Set(catalog.map((t) => t.id)).size).toBe(catalog.length);
    for (const task of catalog) {
      for (const variant of task.variants) {
        expect(catalogTaskSources(variant).length).toBe(
          variant.forModes.length + variant.forSchemas.length,
        );
        expect(catalogTaskSources(variant).length).toBeGreaterThan(0);
        expect(
          customTaskText({ title: task.title, text: variant.text }).length,
        ).toBeLessThanOrEqual(TASK_TEXT_MAX);
      }
    }
  });

  // Задание из каталога уходит и клиенту без аккаунта: отсылка к экрану приложения для него невыполнима.
  const APP_REFERENCE =
    /«Практик|«Паттерн|«Сегодня»|«Мой путь»|в приложени|в кабинет|на сайте|в боте|в (этом )?разделе|во вкладк|откр[оы][йт][а-я]* (в|упражнение|раздел|экран)|наж[аи]?[мт]/i;

  it('ни один текст и ни одно «зачем» не отсылает к экранам приложения', () => {
    expect('Открыть в «Практиках» упражнение «Критик или забота?».').toMatch(
      APP_REFERENCE,
    );
    expect('Когда тянет к еде, экрану или покупкам').not.toMatch(APP_REFERENCE);
    for (const form of [(ty: string) => ty, (_: string, vy: string) => vy]) {
      for (const task of buildTaskCatalog(guide, form)) {
        expect(task.why, task.title).not.toMatch(APP_REFERENCE);
        for (const variant of task.variants) {
          expect(variant.text, task.title).not.toMatch(APP_REFERENCE);
        }
      }
    }
  });

  it('у восьми названий тексты в режимах и схемах разные — видны все варианты', () => {
    const many = catalog.filter((t) => t.variants.length > 1);
    expect(many.map((t) => t.title)).toContain('Прямая просьба');
    expect(many.map((t) => t.title)).toContain('Критик или забота?');
    expect(many).toHaveLength(8);
  });

  it('раздел справочника — у режимов и схем с записью; неизвестного id нет', () => {
    const [mode] = guide.buildModeGuides(tr);
    const [schema] = guide.buildSchemaGuides(tr);
    const sources = catalogTaskSources({
      text: 'x',
      forModes: [mode.modeId, 'no-such-mode'],
      forSchemas: [schema.schemaId],
    });
    expect(sources.map(({ kind, id }) => ({ kind, id }))).toEqual([
      { kind: 'mode', id: mode.modeId },
      { kind: 'schema', id: schema.schemaId },
    ]);
    expect(
      catalogTaskSources({
        text: 'x',
        forModes: ['no-such-mode'],
        forSchemas: [],
      }),
    ).toEqual([]);
  });
});
