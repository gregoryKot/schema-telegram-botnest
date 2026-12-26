// Карта инвалидации ручек /api/therapy/* (src/therapy/*.controller.ts),
// вынесена из apiCacheRules.data.ts (правило №10): строка — решение про роут.
// Клиент в пути (`:c`) — код карточки (urlCode) или id (сервер принимает оба, у
// офлайн-клиента с минусом, `-57`): шаблон, не знавший одной из форм,
// пропускал мутацию, и кабинет до 2 минут показывал старое. Новая мутация с
// :clientId обязана попасть сюда — сверка с контроллерами в
// apiCacheRules.therapy.test.ts.
import type { InvalidationTarget } from './apiCache';
import { numStr, simple, type Rule } from './apiCacheRules.kit';
import { CLIENT_CODE_RE } from '../utils/clientRef';

const T = '/api/therapy';
const FORMER = `${T}/former-therapist`;
const INVITES = `${T}/invites`;
const CLIENTS = `${T}/clients`;
const CLAIMS = `${T}/card-claims`;
// Всё, что кабинет кеширует про задания клиентов (id клиента из ручки неизвестен).
const TASK_KEYS: InvalidationTarget[] = [
  `${T}/tasks`,
  `${T}/tasks/history`,
  `${T}/tasks/former`,
  { prefix: `${T}/tasks/client/` },
];
const MODE_MAPS = { prefix: `${T}/mode-maps/` };
const PLANS = { prefix: `${T}/plan/` };
const TASK_PLAN = [...TASK_KEYS, PLANS];
const PATHS = { prefix: `${T}/path/` };
const GUIDE_MARKS = { prefix: `${T}/guide-marks` };
const FULL_CONCEPTS = { prefix: `${T}/full-concept` };
const CODE = CLIENT_CODE_RE.source.replace(/^\^|\$$/g, '');
/** Ручка `/api/therapy/<tail>`; `:c` — клиент (группа 1: id или код). */
const route = (tail: string) =>
  new RegExp(`^/api/therapy/${tail.replace(':c', `(-?\\d+|${CODE})`)}$`);

const CLIENT_GETS = [
  'client-data',
  'client-history',
  'notes',
  'conceptualization',
  'tasks/client',
  'mode-maps',
  'plan',
  'path',
];
/** Всё, что кабинет кеширует про одного клиента (GET с :clientId). */
const clientKeys = (id: string): InvalidationTarget[] => [
  ...CLIENT_GETS.map((p) => `${T}/${p}/${id}`),
  { prefix: `${T}/client/${id}/` }, // diary, schema-notes, mode-notes
];
/** То же про всех клиентов: код слитой карточки переезжает на аккаунт, а из ручки он неизвестен. */
const ANY_CLIENT: InvalidationTarget[] = [...CLIENT_GETS, 'client'].map(
  (p) => ({ prefix: `${T}/${p}/` }),
);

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
  simple('POST', route('clients/:c/invite'), INVITES),
  simple('DELETE', /^\/api\/therapy\/invites\/\d+$/, INVITES),
  simple('POST', /^\/api\/therapy\/clients\/virtual$/, CLIENTS),
  // Удаление стирает связь, заметки, концептуализацию, карты режимов, а у
  // офлайн-клиента и задания (remove-client.ts) — сбрасываем всё про клиента.
  {
    method: 'DELETE',
    pattern: route('clients/:c'),
    targets: (m) => [CLIENTS, ...clientKeys(m[1])],
  },
  simple('POST', route('rename-client/:c'), CLIENTS),
  // Сверка «тот же человек?» (S8): «Да» переносит записи и код карточки на аккаунт.
  {
    method: 'POST',
    pattern: route('card-claims/:c'),
    targets: (m, body) => [
      CLAIMS,
      CLIENTS,
      ...(body?.accept === true ? ANY_CLIENT : clientKeys(m[1])),
    ],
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
        ? [`${T}/tasks`, `${T}/tasks/client/${clientId}`]
        : [`${T}/tasks`];
    },
  },
  // completeTask(id) — clientId владельца задачи неизвестен из одного id.
  simple('POST', /^\/api\/therapy\/tasks\/\d+\/complete$/, ...TASK_PLAN),
  // deleteTherapyTask(id) — терапевт удаляет задание; клиент задания из id
  // неизвестен (офлайн-клиент — отрицательный id), сбрасываем задания всех
  // клиентов кабинета, списки клиента и план (пункт теряет «выдано заданием»).
  simple('DELETE', /^\/api\/therapy\/tasks\/\d+(\/former)?$/, ...TASK_PLAN),
  {
    method: 'POST',
    pattern: route('notes/:c'),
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
    pattern: route('session-info/:c'),
    targets: (m) => [`${T}/client-data/${m[1]}`, CLIENTS],
  },
  // Данные клиента несут ysqRequestPending: после запроса YSQ карточка,
  // открытая заново, обязана показать «запрос отправлен» (QA 2026-11). Сам
  // запрос — задание клиенту: оно сразу видно в его заданиях.
  {
    method: 'POST',
    pattern: route('request-ysq/:c'),
    targets: (m) => [`${T}/client-data/${m[1]}`, `${T}/tasks/client/${m[1]}`],
  },
  // Список клиентов несёт схемы из концептуализации (getClients); /append и /needs (колесо потребностей) — холст, /remove — «Убрать» в справочнике.
  {
    method: 'POST',
    pattern: route('conceptualization/:c(?:/(?:append|needs|remove))?'),
    targets: (m) => [`${T}/conceptualization/${m[1]}`, CLIENTS],
  },
  // «Показать клиенту»: GET концептуализации несёт sharedWithClientAt — без строки вкладка 15 с показывала бы прежнее.
  {
    method: 'PATCH',
    pattern: route('conceptualization/:c/share'),
    targets: (m) => [`${T}/conceptualization/${m[1]}`],
  },
  // Карты режимов (ModeMapSelector, «Открыть на холсте»): без строки новая
  // карта не попадала в список, а правки холста пропадали при возврате на
  // вкладку. PATCH/DELETE знают только mapId — список клиента неизвестен,
  // сбрасываем карты кабинета целиком.
  {
    method: 'POST',
    pattern: route('mode-maps/:c'),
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
    pattern: route('plan/order/:c'),
    targets: (m) => [`${T}/plan/${m[1]}`],
  },
  // Путь терапии (#1522): ручки с :clientId знают клиента, правка/смена/удаление
  // этапа знают только id этапа — сбрасываем пути кабинета целиком. Сборка создаёт пункты
  // плана, а удаление пути или этапа снимает с них фазу — план перечитывается вместе с путём.
  {
    method: 'POST',
    pattern: route('path/:c(?:/phases(?:/order)?)?'),
    targets: (m) => [`${T}/path/${m[1]}`, `${T}/plan/${m[1]}`],
  },
  {
    method: 'PATCH',
    pattern: route('path/:c(?:/shown)?'),
    targets: (m) => [`${T}/path/${m[1]}`],
  },
  {
    method: 'DELETE',
    pattern: route('path/:c'),
    targets: (m) => [`${T}/path/${m[1]}`, `${T}/plan/${m[1]}`],
  },
  simple('PATCH', /^\/api\/therapy\/path\/phases\/\d+$/, PATHS),
  simple(
    'POST',
    /^\/api\/therapy\/path\/phases\/\d+\/(?:advance|reopen)$/,
    PATHS,
    PLANS, // reopen возвращает дела отменённой фазы в «намечено»
  ),
  simple('DELETE', /^\/api\/therapy\/path\/phases\/\d+$/, PATHS, PLANS),
  // «Про клиента» (#1484): отметка меняет и список клиента, и «уже отмечено» по адресу.
  simple('PUT', route('full-concept/:c'), FULL_CONCEPTS),
  simple('PUT', route('guide-marks/:c'), GUIDE_MARKS),
  simple('DELETE', /^\/api\/therapy\/guide-marks\/items\/\d+$/, GUIDE_MARKS),
  simple('POST', /^\/api\/therapy\/custom-modes$/, `${T}/custom-modes`),
  simple('DELETE', /^\/api\/therapy\/custom-modes\/\d+$/, `${T}/custom-modes`),
];
