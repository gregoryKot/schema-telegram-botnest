// «Справочник» терапевта (#995, /cabinet/guide): открыл раздел; оттуда — лист режима, схемы, потребности, техники, «Для терапевта», запроса, фазы.
export const CABINET_GUIDE_OPEN_EVENT = 'cabinet_guide_open';
export const CABINET_GUIDE_SHEET_EVENTS = {
  mode: 'cabinet_guide_mode_open',
  schema: 'cabinet_guide_schema_open',
  technique: 'cabinet_guide_technique_open',
  note: 'cabinet_guide_note_open',
  need: 'cabinet_guide_need_open',
  concern: 'cabinet_guide_concern_open',
  phase: 'cabinet_guide_phase_open',
} as const;
// «Схемы» в «Справочнике» переключили на вид «Таблицей»: все схемы и три копинга рядом.
export const CABINET_GUIDE_TABLE_EVENT = 'cabinet_guide_table_open';
// Первый заход в «Справочник»: нажал «Открыть путь терапии» на листе «С чего начать».
export const CABINET_GUIDE_START_EVENT = 'cabinet_guide_start_path';
// Карточка-ответ над выдачей поиска «Справочника»: показана / переход по её ссылке. Без меты: ни листа, ни запроса.
export const CABINET_GUIDE_ANSWER_EVENTS = {
  show: 'cabinet_guide_answer_show',
  link: 'cabinet_guide_answer_link',
} as const;
// Виды отметки «Про клиента» (#1484): meta.kind серверного события guide_mark_added; парный список — GUIDE_MARK_KINDS бэка.
export type GuideMarkKind =
  | 'schema'
  | 'mode'
  | 'technique'
  | 'note'
  | 'concern'
  | 'phase'
  | 'need'
  | 'coping';
export type GuideClientContextFrom =
  'concept' | 'guide_clients' | 'plan_advice' | 'card_term'; // «Концептуализация» / клиент по имени / «План работы» / имя сущности в карточке клиента
export type GuideClientContextKind =
  'mode' | 'schema' | 'concern' | 'note' | 'all' | 'need' | 'technique'; // «для клиента» (#1856): meta { from, kind } шлётся api.trackEvent('guide_client_context_open', meta)
/** «В плане у» на листе справочника: тап по имени клиента — его «План работы»; без meta. */
export const GUIDE_PLAN_CLIENT_OPEN_EVENT = 'guide_plan_client_open';
export type GuideConceptAddFrom = 'badge' | 'clients_block' | 'card'; // события guide_concept_add и guide_concept_remove: плашка в «Справочнике» / блок «У клиентов» / плашка в карточке клиента
