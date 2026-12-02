// Карта инвалидации ручек /api/therapy/* (src/therapy/*.controller.ts),
// вынесена из apiCacheRules.data.ts (правило №10): строка — решение про роут.
// Id клиента в пути — `(-?\d+)`, с минусом: у офлайн-клиента это
// -TherapyRelation.id (`-57`). До 2026-10 шаблоны были `\d+`, офлайн-клиент
// мимо них проходил, и кабинет до 2 минут показывал старое. Новая мутация с
// :clientId обязана попасть сюда — сверка с контроллерами в
// apiCacheRules.therapy.test.ts.
import type { InvalidationTarget } from './apiCache';
import { numStr, simple, type Rule } from './apiCacheRules.kit';

const T = '/api/therapy';
const FORMER = `${T}/former-therapist`;
const INVITES = `${T}/invites`;
const CLIENTS = `${T}/clients`;
const CLAIMS = `${T}/card-claims`;
// Канбан «Задания» (tasks/all) и всё, что кабинет кеширует про задания клиентов (id клиента из ручки неизвестен).
const ALL_TASKS = `${T}/tasks/all`;
const TASK_KEYS: InvalidationTarget[] = [
  `${T}/tasks`,
  `${T}/tasks/history`,
  `${T}/tasks/former`,
  ALL_TASKS,
  { prefix: `${T}/tasks/client/` },
];
const MODE_MAPS = { prefix: `${T}/mode-maps/` };
const PLANS = { prefix: `${T}/plan/` };
const PATHS = { prefix: `${T}/path/` };
const GUIDE_MARKS = { prefix: `${T}/guide-marks` };

/** Всё, что кабинет кеширует про одного клиента (GET с :clientId). */
const clientKeys = (id: string): InvalidationTarget[] => [
  `${T}/client-data/${id}`,
  `${T}/client-history/${id}`,
  `${T}/notes/${id}`,
  `${T}/conceptualization/${id}`,
  `${T}/tasks/client/${id}`,
  `${T}/mode-maps/${id}`,
  `${T}/plan/${id}`,
  `${T}/path/${id}`,
  { prefix: `${T}/client/${id}/` }, // diary, schema-notes, mode-notes
];

export const THERAPY_RULES: Rule[] = [
  // Сообщение о бывшем терапевте зависит от живой связи (former-therapist-
  // info.ts); отключение делает задания терапевта личными (end-client-relations.ts).
  simple('POST', /^\/api\/therapy\/join$/, `${T}/relation`, FORMER),
  simple(
    'DELETE',
    /^\/api\/therapy\/relation$/,
    `${T}/relation`,
    FORMER,
    `${T}/tasks`,
  ),
  // «Ждут подключения»: новое и отозванное меняют список сразу; принятое
  // клиентом уходит на чужом запросе — 15 секунд кеша допустимы.
  simple('POST', /^\/api\/therapy\/invite$/, INVITES),
  // Приглашение из карточки офлайн-клиента сразу видно в «Ждут подключения» и в карточке.
  simple('POST', /^\/api\/therapy\/clients\/-?\d+\/invite$/, INVITES),
  simple('DELETE', /^\/api\/therapy\/invites\/\d+$/, INVITES),
  simple('POST', /^\/api\/therapy\/clients\/virtual$/, CLIENTS),
  // Удаление стирает связь, заметки, концептуализацию, карты режимов, а у
  // офлайн-клиента и задания (remove-client.ts) — сбрасываем всё про клиента.
  {
    method: 'DELETE',
    pattern: /^\/api\/therapy\/clients\/(-?\d+)$/,
    targets: (m) => [CLIENTS, ALL_TASKS, ...clientKeys(m[1])],
  },
  simple('POST', /^\/api\/therapy\/rename-client\/-?\d+$/, CLIENTS, ALL_TASKS),
  // Сверка «тот же человек?» (S8): «Да» переносит записи карточки на аккаунт.
  {
    method: 'POST',
    pattern: /^\/api\/therapy\/card-claims\/(-?\d+)$/,
    targets: (m) => [CLAIMS, CLIENTS, ALL_TASKS, ...clientKeys(m[1])],
  },
  simple('POST', /^\/api\/therapy\/become-therapist$/, `${T}/request`),
  simple('POST', /^\/api\/therapy\/request$/, `${T}/request`),
  simple('POST', /^\/api\/therapy\/therapist-view$/, '/api/user-flags'),
  simple(
    'DELETE',
    /^\/api\/therapy\/therapist-role$/,
    '/api/user-flags',
    CLIENTS,
    INVITES,
  ),
  {
    method: 'POST',
    pattern: /^\/api\/therapy\/tasks$/,
    targets: (_m, body) => {
      const clientId = numStr(body?.clientId);
      return clientId
        ? [`${T}/tasks`, `${T}/tasks/client/${clientId}`, ALL_TASKS]
        : [`${T}/tasks`];
    },
  },
  // completeTask(id) — clientId владельца задачи неизвестен из одного id.
  // Задание офлайн-клиента закрывает терапевт — меняется и доска (tasks/all).
  simple('POST', /^\/api\/therapy\/tasks\/\d+\/complete$/, ...TASK_KEYS, PLANS),
  // deleteTherapyTask(id) — терапевт удаляет задание; клиент задания из id
  // неизвестен (офлайн-клиент — отрицательный id), сбрасываем задания всех
  // клиентов кабинета, доску и списки самого клиента.
  // Пункт плана, выданный этим заданием, теряет отметку «выдано заданием».
  simple('DELETE', /^\/api\/therapy\/tasks\/\d+(\/former)?$/, ...TASK_KEYS, PLANS),
  {
    method: 'POST',
    pattern: /^\/api\/therapy\/notes\/(-?\d+)$/,
    // Запись переводит отмеченные пункты плана planned → active.
    targets: (m) => [`${T}/notes/${m[1]}`, `${T}/plan/${m[1]}`],
  },
  // deleteTherapistNote(noteId) — clientId заметки неизвестен из noteId; пункты,
  // которые она перевела в «в работе», возвращаются — сбрасываем и планы.
  simple(
    'DELETE',
    /^\/api\/therapy\/notes\/\d+$/,
    { prefix: `${T}/notes/` },
    PLANS,
  ),
  {
    method: 'POST',
    pattern: /^\/api\/therapy\/session-info\/(-?\d+)$/,
    targets: (m) => [`${T}/client-data/${m[1]}`, CLIENTS],
  },
  // Данные клиента несут ysqRequestPending: после запроса YSQ карточка,
  // открытая заново, обязана показать «запрос отправлен» (QA 2026-11). Сам
  // запрос — задание клиенту: оно сразу видно в его заданиях и на доске.
  {
    method: 'POST',
    pattern: /^\/api\/therapy\/request-ysq\/(-?\d+)$/,
    targets: (m) => [
      `${T}/client-data/${m[1]}`,
      `${T}/tasks/client/${m[1]}`,
      ALL_TASKS,
    ],
  },
  // Список клиентов несёт схемы из концептуализации (getClients); /append и /needs (колесо потребностей) — холст, /remove — «Убрать» в справочнике.
  {
    method: 'POST',
    pattern:
      /^\/api\/therapy\/conceptualization\/(-?\d+)(?:\/(?:append|needs|remove))?$/,
    targets: (m) => [`${T}/conceptualization/${m[1]}`, CLIENTS],
  },
  // «Показать клиенту»: GET концептуализации несёт sharedWithClientAt — без строки вкладка 15 с показывала бы прежнее.
  {
    method: 'PATCH',
    pattern: /^\/api\/therapy\/conceptualization\/(-?\d+)\/share$/,
    targets: (m) => [`${T}/conceptualization/${m[1]}`],
  },
  // Карты режимов (ModeMapSelector, «Открыть на холсте»): без строки новая
  // карта не попадала в список, а правки холста пропадали при возврате на
  // вкладку. PATCH/DELETE знают только mapId — список клиента неизвестен,
  // сбрасываем карты кабинета целиком.
  {
    method: 'POST',
    pattern: /^\/api\/therapy\/mode-maps\/(-?\d+)$/,
    targets: (m) => [`${T}/mode-maps/${m[1]}`],
  },
  simple('PATCH', /^\/api\/therapy\/mode-maps\/map\/\d+$/, MODE_MAPS),
  simple('DELETE', /^\/api\/therapy\/mode-maps\/map\/\d+$/, MODE_MAPS),
  // План работы: создание идёт сразу нескольким клиентам, правка и удаление
  // знают только id пункта — сбрасываем планы кабинета целиком.
  simple('POST', /^\/api\/therapy\/plan$/, PLANS),
  simple('PATCH', /^\/api\/therapy\/plan\/items\/\d+$/, PLANS),
  // Пункт, выданный заданием, уносит с собой невыполненное задание клиента, а из
  // заметок сессий (и «Из плана» там) — свой id.
  simple(
    'DELETE',
    /^\/api\/therapy\/plan\/items\/\d+$/,
    PLANS,
    { prefix: `${T}/notes/` },
    ...TASK_KEYS,
  ),
  {
    method: 'POST',
    pattern: /^\/api\/therapy\/plan\/order\/(-?\d+)$/,
    targets: (m) => [`${T}/plan/${m[1]}`],
  },
  // Путь терапии (#1522): ручки с :clientId знают клиента, правка/смена/удаление
  // этапа знают только id этапа — сбрасываем пути кабинета целиком.
  {
    method: 'POST',
    pattern: /^\/api\/therapy\/path\/(-?\d+)(?:\/phases(?:\/order)?)?$/,
    targets: (m) => [`${T}/path/${m[1]}`],
  },
  {
    method: 'PATCH',
    pattern: /^\/api\/therapy\/path\/(-?\d+)$/,
    targets: (m) => [`${T}/path/${m[1]}`],
  },
  {
    method: 'DELETE',
    pattern: /^\/api\/therapy\/path\/(-?\d+)$/,
    targets: (m) => [`${T}/path/${m[1]}`],
  },
  simple('PATCH', /^\/api\/therapy\/path\/phases\/\d+$/, PATHS),
  simple('POST', /^\/api\/therapy\/path\/phases\/\d+\/advance$/, PATHS),
  simple('DELETE', /^\/api\/therapy\/path\/phases\/\d+$/, PATHS),
  // «Про клиента» (#1484): отметка меняет и список клиента, и «уже отмечено» по адресу.
  simple('PUT', /^\/api\/therapy\/guide-marks\/-?\d+$/, GUIDE_MARKS),
  simple('DELETE', /^\/api\/therapy\/guide-marks\/items\/\d+$/, GUIDE_MARKS),
  simple('POST', /^\/api\/therapy\/custom-modes$/, `${T}/custom-modes`),
  simple('DELETE', /^\/api\/therapy\/custom-modes\/\d+$/, `${T}/custom-modes`),
];
