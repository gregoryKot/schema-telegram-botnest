/**
 * Событие «Карты себя»: переход-мост между картой и соседними экранами.
 * Отдельный файл — analytics.constants.ts упёрся в храповик размера (№10).
 *
 * Шлёт сайт константой SELF_MAP_LINK_EVENT, meta { to }. Санитайзер — src/api/analytics-meta.sanitize-self-map.ts,
 * блок /stats — src/stats/self-map-metrics.format.ts. weekly_repeat_queued — серверное, meta.kind mode|need.
 */
export const SELF_MAP_EVENTS = [
  'self_map_link',
  'weekly_repeat_queued',
] as const;

/** Куда ведёт переход: meta.to. */
export const SELF_MAP_LINK_TARGETS = [
  'mode', // тап по режиму на карте — карточка режима
  'schema', // тап по схеме в полосе «Откуда тянется»
  'patterns', // с карты в «Мои паттерны»
  'ysq_test', // из полосы «Откуда тянется» в тест на схемы
  'map', // из «Моих паттернов» (вкладка «Режимы») на карту себя
  'reply', // «Ответить этой части» на карте
  'reply_shown', // экран «ответить себе» открылся
  'reply_ready', // «Сказать это себе» с готовой фразой
  'reply_own', // то же своими словами
  'reply_skip', // «Пропустить»
  'new_case', // «Разобрать момент» на карте
  'critic', // экран про Карающего Критика с карты
  'critic_diary', // он же после записи дневника режимов
  'critic_say', // на нём «Сказать это себе» (не «Ответить себе»: без reply_shown)
  'critic_person', // на нём «Мне нужен человек»
  'critic_breathe', // на нём «Подышать одну минуту»
  'critic_help', // на нём «Мне очень плохо»
  'child', // экран поддержки, когда вперёд вышла детская часть
  'child_say', // на нём «Сказать это себе»
  'child_person', // «Мне нужен человек»
  'child_breathe', // «Подышать одну минуту»
  'child_help', // «Мне очень плохо»
  'path_screen', // «Мой путь» открыт из шапки «Мой путь · N из 5»
  'path_step', // главная кнопка шага на «Моём пути»
  'path_feed', // с «Моего пути» в ленту записей
  'plan_open', // открыли «Мой план на трудный день»
  'plan_saved', // «Сохранить план»
  'plan_deleted', // «Удалить план»
  'plan_reminders_off', // «Дальше самостоятельно · выключить напоминания»
] as const;

export type SelfMapLinkTarget = (typeof SELF_MAP_LINK_TARGETS)[number];

export const SELF_MAP_LINK_TARGET_SET: ReadonlySet<string> = new Set(
  SELF_MAP_LINK_TARGETS,
);
