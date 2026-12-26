/// <reference types="node" />
// Карта инвалидации кабинета терапевта (apiCacheRules.therapy.ts) и
// офлайн-клиенты. Их id отрицательный (-TherapyRelation.id), а шаблоны `\d+`
// минус не брали: после удаления офлайн-клиент висел в списке, «Сегодня» и
// сайдбаре, заметка и новое имя не показывались до 2 минут (QA 2026-10-26).
// Полноту держим от источника истины — декораторов контроллеров, а не от
// списка в этом файле: новая ручка с :clientId без правила краснеет здесь.
import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RULES } from './apiCacheRules.data';
import { applyMutationInvalidation } from './apiCacheRules';
import { cachedGet, clearApiCache, type InvalidationTarget } from './apiCache';

const THERAPY_DIR = join(__dirname, '..', '..', '..', 'src', 'therapy');

/** Мутации с id клиента в пути, которым сбрасывать нечего, — с причиной.
 *  request-ysq здесь был до QA 2026-11: теперь он меняет client-data
 *  (ysqRequestPending) и сбрасывает её. */
const NO_RULE: Record<string, string> = {};

function clientIdMutations(): { key: string; method: string; path: string }[] {
  const found: { key: string; method: string; path: string }[] = [];
  for (const file of readdirSync(THERAPY_DIR)) {
    if (!file.endsWith('.controller.ts')) continue;
    const src = readFileSync(join(THERAPY_DIR, file), 'utf8');
    const prefix = src.match(/@Controller\('([^']*)'\)/)?.[1] ?? '';
    for (const m of src.matchAll(
      /@(Post|Delete|Patch)\('([^']*:clientId[^']*)'\)/g,
    )) {
      const method = m[1].toUpperCase();
      const path = `/${prefix}/${m[2]}`;
      found.push({ key: `${method} ${path}`, method, path });
    }
  }
  return found;
}

function targetsOf(method: string, path: string): InvalidationTarget[] | null {
  const hits = RULES.filter((r) => r.method === method && r.pattern.test(path));
  if (hits.length === 0) return null;
  return hits.flatMap(
    (r) => r.targets?.(path.match(r.pattern)!, undefined) ?? [],
  );
}

const withId = (
  t: InvalidationTarget,
  from: string,
  to: string,
): InvalidationTarget =>
  typeof t === 'string'
    ? t.replace(`/${from}`, `/${to}`)
    : { prefix: t.prefix.replace(`/${from}/`, `/${to}/`) };

// Т8 (Б): фронт адресует клиента кодом карточки (urlCode) — код обязан сбрасывать то же, что id.
const CODE = 'ghjkmnpq';

describe('мутации с :clientId — офлайн-клиент (-57) и код карточки сбрасывают то же, что 57', () => {
  const mutations = clientIdMutations();
  const ruled = mutations.filter((m) => !(m.key in NO_RULE));

  it('ручки найдены в контроллерах (иначе проверка вечнозелёная)', () => {
    expect(ruled.length).toBeGreaterThanOrEqual(6);
  });

  it.each(ruled)('$key', ({ method, path }) => {
    const pos = targetsOf(method, path.replace(':clientId', '57'));
    const neg = targetsOf(method, path.replace(':clientId', '-57'));
    const byCode = targetsOf(method, path.replace(':clientId', CODE));
    expect(
      pos,
      `нет правила в apiCacheRules.therapy.ts для ${method} ${path}`,
    ).not.toBeNull();
    expect(pos!.length).toBeGreaterThan(0);
    expect(neg).toEqual(pos!.map((t) => withId(t, '57', '-57')));
    expect(byCode).toEqual(pos!.map((t) => withId(t, '57', CODE)));
  });

  it('каждое исключение NO_RULE всё ещё есть в контроллерах', () => {
    const live = new Set(mutations.map((m) => m.key));
    expect(Object.keys(NO_RULE).filter((k) => !live.has(k))).toEqual([]);
  });

  // Контрольный образец: выдуманная ручка с :clientId не покрыта ничем.
  it('незарегистрированная ручка с id клиента НЕ считается покрытой', () => {
    expect(targetsOf('POST', '/api/therapy/no-such-route/-57')).toBeNull();
    expect(targetsOf('POST', `/api/therapy/no-such-route/${CODE}`)).toBeNull();
  });

  // Контрольный образец формы кода: 8 букв, но с «i» — не код и не id.
  it('строка не по форме кода не ловится шаблоном клиента', () => {
    expect(targetsOf('POST', '/api/therapy/notes/ghjkmnpi')).toBeNull();
  });
});

async function seed(
  paths: string[],
): Promise<Record<string, Mock<() => Promise<unknown>>>> {
  const fetchers: Record<string, Mock<() => Promise<unknown>>> = {};
  for (const p of paths) {
    fetchers[p] = vi.fn(() => Promise.resolve(`data:${p}`));
    await cachedGet(p, fetchers[p]);
  }
  return fetchers;
}

/** Сколько раз ключ сходил в сеть после мутации: 2 — сброшен, 1 — остался в кеше. */
async function refetched(
  f: Record<string, Mock<() => Promise<unknown>>>,
): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const p of Object.keys(f)) {
    await cachedGet(p, f[p]);
    out[p] = f[p].mock.calls.length;
  }
  return out;
}

describe('applyMutationInvalidation: офлайн-клиент сохранил → кабинет видит новое', () => {
  beforeEach(() => clearApiCache());

  it('DELETE клиента -57: список и данные -57 сброшены, соседний 57 цел', async () => {
    const f = await seed([
      '/api/therapy/clients',
      '/api/therapy/notes/-57',
      '/api/therapy/client/-57/diary',
      '/api/therapy/notes/57',
    ]);
    applyMutationInvalidation('DELETE', '/api/therapy/clients/-57', undefined);
    expect(await refetched(f)).toEqual({
      '/api/therapy/clients': 2,
      '/api/therapy/notes/-57': 2,
      '/api/therapy/client/-57/diary': 2,
      '/api/therapy/notes/57': 1,
    });
  });

  // QA 2026-11, К1: запрос YSQ — задание клиенту, его видно в заданиях
  // клиента сразу, а не через 15 секунд кеша.
  it('запрос YSQ -57: данные и задания клиента -57 сброшены, соседний 57 цел', async () => {
    const f = await seed([
      '/api/therapy/client-data/-57',
      '/api/therapy/client-data/57',
      '/api/therapy/tasks/client/-57',
      '/api/therapy/tasks/client/57',
      '/api/therapy/clients',
    ]);
    applyMutationInvalidation('POST', '/api/therapy/request-ysq/-57', '{}');
    expect(await refetched(f)).toEqual({
      '/api/therapy/client-data/-57': 2,
      '/api/therapy/client-data/57': 1,
      '/api/therapy/tasks/client/-57': 2,
      '/api/therapy/tasks/client/57': 1,
      '/api/therapy/clients': 1,
    });
  });

  it('переименование -57 сбрасывает список клиентов', async () => {
    const f = await seed(['/api/therapy/clients']);
    applyMutationInvalidation(
      'POST',
      '/api/therapy/rename-client/-57',
      '{"alias":"А"}',
    );
    expect(await refetched(f)).toEqual({
      '/api/therapy/clients': 2,
    });
  });

  it('заметка -57 сбрасывает заметки -57, но не 57', async () => {
    const f = await seed(['/api/therapy/notes/-57', '/api/therapy/notes/57']);
    applyMutationInvalidation('POST', '/api/therapy/notes/-57', '{"text":"x"}');
    expect(await refetched(f)).toEqual({
      '/api/therapy/notes/-57': 2,
      '/api/therapy/notes/57': 1,
    });
  });

  // #963: холст «Графических карт» дописывает в концептуализацию (/append) — вкладка
  // полей и следующая открытая карта читают свежее так же, как после сохранения полей.
  it.each([
    '/api/therapy/conceptualization/-57',
    '/api/therapy/conceptualization/-57/append',
  ])(
    'POST %s сбрасывает концептуализацию -57 и список клиентов, но не 57',
    async (path) => {
      const f = await seed([
        '/api/therapy/conceptualization/-57',
        '/api/therapy/conceptualization/57',
        '/api/therapy/clients',
      ]);
      applyMutationInvalidation(
        'POST',
        path,
        '{"modeIds":["demanding_critic"]}',
      );
      expect(await refetched(f)).toEqual({
        '/api/therapy/conceptualization/-57': 2,
        '/api/therapy/conceptualization/57': 1,
        '/api/therapy/clients': 2,
      });
    },
  );

  it('PATCH «Показать клиенту» сбрасывает концептуализацию этого клиента, не соседнего', async () => {
    const f = await seed([
      '/api/therapy/conceptualization/57',
      '/api/therapy/conceptualization/58',
    ]);
    applyMutationInvalidation(
      'PATCH',
      '/api/therapy/conceptualization/57/share',
      '{"shared":true}',
    );
    expect(await refetched(f)).toEqual({
      '/api/therapy/conceptualization/57': 2,
      '/api/therapy/conceptualization/58': 1,
    });
  });

  it('дата сессии -57 сбрасывает данные клиента и список («Сегодня»)', async () => {
    const f = await seed([
      '/api/therapy/client-data/-57',
      '/api/therapy/clients',
    ]);
    applyMutationInvalidation('POST', '/api/therapy/session-info/-57', '{}');
    expect(await refetched(f)).toEqual({
      '/api/therapy/client-data/-57': 2,
      '/api/therapy/clients': 2,
    });
  });

  it('заметка по коду карточки сбрасывает заметки и план этого кода, не соседнего', async () => {
    const f = await seed([
      `/api/therapy/notes/${CODE}`,
      `/api/therapy/plan/${CODE}`,
      '/api/therapy/notes/abcdefgh',
    ]);
    applyMutationInvalidation(
      'POST',
      `/api/therapy/notes/${CODE}`,
      '{"text":"x"}',
    );
    expect(await refetched(f)).toEqual({
      [`/api/therapy/notes/${CODE}`]: 2,
      [`/api/therapy/plan/${CODE}`]: 2,
      '/api/therapy/notes/abcdefgh': 1,
    });
  });

  // «Да» сверки переносит код карточки на аккаунт: под ним в кеше лежат данные карточки,
  // а какой это код, ручка не знает — сбрасываются данные всех клиентов.
  it('сверка «Да» сбрасывает данные всех клиентов, «Нет» — только ответившего', async () => {
    const paths = [
      `/api/therapy/notes/${CODE}`,
      `/api/therapy/client/${CODE}/diary`,
      '/api/therapy/notes/abcdefgh',
      '/api/therapy/clients',
      '/api/therapy/card-claims',
    ];
    const f = await seed(paths);
    applyMutationInvalidation(
      'POST',
      '/api/therapy/card-claims/abcdefgh',
      '{"cardId":57,"accept":false}',
    );
    expect(await refetched(f)).toEqual({
      [`/api/therapy/notes/${CODE}`]: 1,
      [`/api/therapy/client/${CODE}/diary`]: 1,
      '/api/therapy/notes/abcdefgh': 2,
      '/api/therapy/clients': 2,
      '/api/therapy/card-claims': 2,
    });
    applyMutationInvalidation(
      'POST',
      '/api/therapy/card-claims/abcdefgh',
      '{"cardId":57,"accept":true}',
    );
    expect(await refetched(f)).toEqual({
      [`/api/therapy/notes/${CODE}`]: 2,
      [`/api/therapy/client/${CODE}/diary`]: 2,
      '/api/therapy/notes/abcdefgh': 3,
      '/api/therapy/clients': 3,
      '/api/therapy/card-claims': 3,
    });
  });

  it('задание по коду карточки (clientId в теле) сбрасывает задания этого кода', async () => {
    const f = await seed([`/api/therapy/tasks/client/${CODE}`]);
    applyMutationInvalidation(
      'POST',
      '/api/therapy/tasks',
      JSON.stringify({ clientId: CODE, text: 'x' }),
    );
    expect(await refetched(f)).toEqual({
      [`/api/therapy/tasks/client/${CODE}`]: 2,
    });
  });

  it('задание офлайн-клиенту (clientId: -57 в теле) сбрасывает его задания', async () => {
    const f = await seed(['/api/therapy/tasks/client/-57']);
    applyMutationInvalidation(
      'POST',
      '/api/therapy/tasks',
      JSON.stringify({ clientId: -57, text: 'x' }),
    );
    expect(await refetched(f)).toEqual({
      '/api/therapy/tasks/client/-57': 2,
    });
  });

  // QA 2026-10-26: задание нельзя было удалить; удалённое не должно висеть в
  // карточке клиента (в том числе офлайн, -57) до 2 минут.
  it('удаление и отметка задания терапевтом сбрасывают задания клиентов', async () => {
    for (const [method, path] of [
      ['DELETE', '/api/therapy/tasks/9'],
      ['POST', '/api/therapy/tasks/9/complete'],
    ]) {
      clearApiCache();
      const f = await seed([
        '/api/therapy/tasks/client/-57',
        '/api/therapy/tasks/client/57',
        '/api/therapy/clients',
        '/api/therapy/plan/57',
      ]);
      applyMutationInvalidation(method, path, undefined);
      expect(await refetched(f)).toEqual({
        '/api/therapy/tasks/client/-57': 2,
        '/api/therapy/tasks/client/57': 2,
        '/api/therapy/clients': 1,
        '/api/therapy/plan/57': 2, // пункт плана теряет «выдано заданием»
      });
    }
  });

  it('удаление пункта плана сбрасывает план и задания клиентов', async () => {
    const f = await seed([
      '/api/therapy/plan/57',
      '/api/therapy/tasks/client/57',
      '/api/therapy/clients',
    ]);
    applyMutationInvalidation('DELETE', '/api/therapy/plan/items/4', undefined);
    expect(await refetched(f)).toEqual({
      '/api/therapy/plan/57': 2,
      '/api/therapy/tasks/client/57': 2,
      '/api/therapy/clients': 1,
    });
  });

  it('удаление пункта плана сбрасывает и журнал «Из плана» в заметках', async () => {
    const f = await seed([
      '/api/therapy/notes/57/plan-work',
      '/api/therapy/clients',
    ]);
    applyMutationInvalidation('DELETE', '/api/therapy/plan/items/4', undefined);
    expect(await refetched(f)).toEqual({
      '/api/therapy/notes/57/plan-work': 2,
      '/api/therapy/clients': 1,
    });
  });

  it('запись и удаление заметки сессии сбрасывают план клиента (статусы пунктов)', async () => {
    const f = await seed(['/api/therapy/plan/57', '/api/therapy/plan/58']);
    applyMutationInvalidation('POST', '/api/therapy/notes/57', '{"text":"x"}');
    expect(await refetched(f)).toEqual({
      '/api/therapy/plan/57': 2,
      '/api/therapy/plan/58': 1,
    });
    applyMutationInvalidation('DELETE', '/api/therapy/notes/9', undefined);
    expect(await refetched(f)).toEqual({
      '/api/therapy/plan/57': 3,
      '/api/therapy/plan/58': 2,
    });
  });

  it('правка карты режимов (PATCH по mapId) сбрасывает карту и список карт клиента', async () => {
    const f = await seed([
      '/api/therapy/mode-maps/-57',
      '/api/therapy/mode-maps/map/3',
    ]);
    applyMutationInvalidation(
      'PATCH',
      '/api/therapy/mode-maps/map/3',
      '{"nodes":[]}',
    );
    expect(await refetched(f)).toEqual({
      '/api/therapy/mode-maps/-57': 2,
      '/api/therapy/mode-maps/map/3': 2,
    });
  });

  // Живой стенд 2026-12: дела сборки создались, а экран показал старый план из кэша.
  it.each([
    ['POST', '/api/therapy/path/57'],
    ['DELETE', '/api/therapy/path/57'],
    ['DELETE', '/api/therapy/path/phases/4'],
  ])('%s %s перечитывает и путь, и план клиента', async (method, url) => {
    const f = await seed(['/api/therapy/path/57', '/api/therapy/plan/57']);
    applyMutationInvalidation(method, url, undefined);
    expect(await refetched(f)).toEqual({
      '/api/therapy/path/57': 2,
      '/api/therapy/plan/57': 2,
    });
  });
});
