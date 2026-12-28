// Нажатия на главной «Сегодня» (правило №8): плитки, карточка задания терапевта ('task', 'tasks_all'),
// «Зачем это?», «Мне плохо» ('sos') и знак «Карты себя»; событие home_tile,
// meta { tile }. 'calm' и 'feed_all' с 2026-11-05 не шлются (ссылок на главной нет),
// оставлены ради старых записей и /stats. Парный allow-list — HOME_TILES (src/analytics).
export const HOME_TILE_EVENT = 'home_tile';

export type HomeTile =
  | 'tracker'
  | 'case'
  | 'diary'
  | 'calm'
  | 'why'
  | 'feed_all'
  | 'selfmap'
  | 'task'
  | 'tasks_all'
  | 'path'
  | 'sos';

// «Пропустить» на вопросе трекера (простой клиент, этап 2). Без meta.
// Парный реестр — HOME_EVENTS в src/analytics/home-events.constants.ts.
export const TRACKER_SKIP_EVENT = 'tracker_skip';

// Сохранение в «Дневнике одной страницей» (простой клиент, этап 3):
// meta { tag, detailed }. Парный реестр — HOME_EVENTS и DIARY_QUICK_TAGS в
// src/analytics/home-events.constants.ts (при добавлении синхронь оба).
export const DIARY_QUICK_SAVE_EVENT = 'diary_quick_save';

export type DiaryQuickTag = 'thought' | 'schema' | 'mode' | 'gratitude';

// «Что дальше» после трекера, дневника и разбора: переход по предложенному шагу.
// meta { from, to }. Парный реестр — NEXT_STEP_* в src/analytics/home-events.constants.ts.
export const DONE_NEXT_STEP_EVENT = 'done_next_step';

export type DoneNextStepFrom =
  'tracker' | 'diary' | 'case_result' | 'mode_diary' | 'notice' | 'ysq_result';
export type DoneNextStepTo =
  'case' | 'practice' | 'mode' | 'schema' | 'map' | 'week';

export interface DoneNextStepMeta {
  from: DoneNextStepFrom;
  to: DoneNextStepTo;
}
