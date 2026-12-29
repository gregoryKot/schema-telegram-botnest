// Блок «Карта себя: переходы» для /stats (правило №8). Чистый форматтер.
import type { SelfMapLinkTarget } from '../analytics/self-map-events.constants';

export type SelfMapMetrics = Record<SelfMapLinkTarget, number>;

export const EMPTY_SELF_MAP_METRICS: SelfMapMetrics = {
  mode: 0,
  schema: 0,
  patterns: 0,
  ysq_test: 0,
  map: 0,
  reply: 0,
  reply_shown: 0,
  reply_ready: 0,
  reply_own: 0,
  reply_skip: 0,
  new_case: 0,
  critic: 0,
  critic_diary: 0,
  critic_say: 0,
  critic_person: 0,
  critic_breathe: 0,
  critic_help: 0,
  child: 0,
  child_say: 0,
  child_person: 0,
  child_breathe: 0,
  child_help: 0,
  path_screen: 0,
  path_step: 0,
  path_feed: 0,
  plan_open: 0,
  plan_saved: 0,
  plan_deleted: 0,
  plan_reminders_off: 0,
};

/** Текстовый блок для /stats. Чистая функция; язык без терминов. */
export function formatSelfMapMetrics(m: SelfMapMetrics): string {
  const lines = ['🗺 <b>Карта себя: переходы</b> (за месяц)'];
  const total = Object.values(m).reduce((sum, n) => sum + n, 0);
  if (total === 0) {
    lines.push('Пока никто не переходил');
    return lines.join('\n');
  }
  lines.push(
    `В карточку режима ${m.mode} · в схему ${m.schema} · в «Мои паттерны» ${m.patterns} · в тест ${m.ysq_test} · из «Моих паттернов» на карту ${m.map}`,
    `С карты: «Ответить этой части» ${m.reply} · разобрать момент ${m.new_case}`,
    `Ответ себе: открыли ${m.reply_shown} · сказали готовой фразой ${m.reply_ready} · своими словами ${m.reply_own} · пропустили ${m.reply_skip}`,
    `Экран про Карающего Критика открыли с карты ${m.critic} · после дневника ${m.critic_diary}`,
    `На нём: сказали фразу себе ${m.critic_say} · позвали человека ${m.critic_person} · подышали ${m.critic_breathe} · «Мне очень плохо» ${m.critic_help}`,
    `Экран про детскую часть открыли ${m.child} · сказали фразу себе ${m.child_say} · позвали человека ${m.child_person} · подышали ${m.child_breathe} · «Мне очень плохо» ${m.child_help}`,
    `«Мой путь»: открыли из шапки ${m.path_screen} · нажали кнопку шага ${m.path_step} · открыли ленту ${m.path_feed}`,
    `План на трудный день: открыли ${m.plan_open} · сохранили ${m.plan_saved} · удалили ${m.plan_deleted} · выключили напоминания ${m.plan_reminders_off}`,
  );
  return lines.join('\n');
}
