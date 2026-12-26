// События кабинета терапевта на сайте — реестр рядом с фичей (вынесен из analytics.constants.ts
// по правилу №10, как CONCEPT_EVENTS). Только сайт, без meta (кроме cabinet_session_work): что именно было на экране
// и кто из клиентов в списке, в событие не попадает (правило №7). Блоки в /stats — src/stats/screen-share-metrics.*, src/stats/guide-reference-metrics.*.
//   cabinet_screen_share_on — терапевт включил «Показ экрана» в левом сайдбаре: список клиентов спрятан в сайдбаре и в палитре «Перейти к…». Выключение не шлётся.
//   cabinet_former_clients_open — терапевт открыл вид «Бывшие клиенты» (записи об ушедших клиентах, только чтение); без meta, имён и id клиентов в событии нет. Блок в /stats — src/stats/former-clients-metrics.*.
//   cabinet_guide_open — открыл «Справочник» в меню терапевта (/cabinet/guide); cabinet_guide_{mode,schema,technique,note,need}_open —
//     открыл оттуда лист режима, схемы, техники, раздела «Для терапевта» или потребности (какой именно — нет). Те же листы из схемы
//     случая клиента — concept_guide_* (concept-events.constants.ts): справочник без клиента считается отдельно.
//   cabinet_guide_answer_show / _link — над выдачей поиска показана карточка-ответ / переход по её ссылке; без листа и запроса.
//   cabinet_session_work    — сохранил итоги сессии с пунктами «Что делали» (#1330); meta { items, kinds }:
//     число пунктов и их виды (technique / exercise / custom). Какая техника и текст полей — нет. Строка в /stats — блок src/stats/concept-graph-metrics.* (рядом с журналом техник).
//   cabinet_client_memo_saved — сохранил заметку «О клиенте» в карточке; meta { length, cleared }: длина текста и очистил ли. Самого текста нет. Строка в /stats — блок src/stats/concept-graph-metrics.*.
//   cabinet_guide_table_open — в «Справочнике» переключил «Схемы» на вид «Таблицей» (все схемы и три копинга).
//   task_assign_source — терапевт назначил задание в листе «Новое задание»; meta { source } из
//     TASK_ASSIGN_SOURCES: плитка-упражнение, «Взять» из справочника, свой текст, «Дать заданием» из листа справочника, шаблон вкладки «Задания». Блок — src/stats/task-assign-metrics.*.
//   search_result_open — в общем поиске (⌘K, у клиента и у терапевта) открыли результат; meta { kind, typed, recent }:
//     вид из SEARCH_RESULT_KINDS (клиент, вкладка его карточки, раздел, лист справочника, задание из справочника, действие; у клиента — схема или режим «Паттернов», упражнение, свой план, своё задание; у всех — статья, настройка), был ли введён запрос и открыт ли результат из «Недавнего». Текста запроса, имени клиента, названий листа и задания нет. Блок — src/stats/search-metrics.*.
//   cabinet_guide_start_path — первый заход в «Справочник»: нажал «Открыть путь терапии».
import { PLAN_PATH_EVENTS } from './path-events.constants';
export const CABINET_EVENTS = [
  'cabinet_session_work',
  'cabinet_client_memo_saved',
  'cabinet_screen_share_on',
  'cabinet_former_clients_open',
  'cabinet_guide_open',
  'cabinet_guide_mode_open',
  'cabinet_guide_schema_open',
  'cabinet_guide_technique_open',
  'cabinet_guide_note_open',
  'cabinet_guide_need_open',
  'cabinet_guide_concern_open',
  'cabinet_guide_phase_open',
  'cabinet_guide_table_open',
  'cabinet_guide_start_path',
  'cabinet_guide_answer_show',
  'cabinet_guide_answer_link',
  'guide_client_context_open', // лист «для клиента»: guide-client-context.constants.ts
  'guide_concept_add', // запись справочника дописана клиенту: тот же файл
  'guide_concept_remove', // и снята «Убрать из концептуализации»
  'guide_plan_client_open', // «В плане у» на листе справочника: тап по имени — план клиента; без meta
  ...PLAN_PATH_EVENTS, // вкладка «План работы» карточки клиента: план, путь клиента
  'task_assign_source',
  'search_result_open',
] as const;

// Парный список фронта — shared/src/share/taskAssignAnalytics.ts (сверка — analytics-sync.invariants.spec.ts).
// prettier-ignore
export const TASK_ASSIGN_SOURCES = ['tile', 'catalog', 'custom', 'guide', 'template'] as const;
export type TaskAssignSource = (typeof TASK_ASSIGN_SOURCES)[number];

// prettier-ignore
export const SEARCH_RESULT_KINDS = [
  'client', 'client_tab', 'section', 'guide', 'task', 'action',
  'pattern', 'exercise', 'plan', 'own_task', 'article', 'setting',
] as const;
export type SearchResultKind = (typeof SEARCH_RESULT_KINDS)[number];
