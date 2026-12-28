// Очередь входов кабинета: один слой за раз (QA 2026-11, A-З7). Порядок: экран
// первого входа (путь, «ты/вы», согласия) → ссылка-приглашение → напоминание.

/** Что показывать сейчас; `wait` — ждём ответа сервера, на экране ничего. */
export type EntryStep = 'first' | 'join' | 'reminder' | 'wait' | 'done';

export function entryStep(s: {
  /** Экран первого входа: решаем, показан или уже не нужен. */
  first: 'checking' | 'show' | 'done';
  /** Параметр запуска разобран (useStartParam отработал). */
  linkHandled: boolean;
  /** Открыто согласие на присоединение по ссылке. */
  join: boolean;
  /** Подсказка про вечернее напоминание: флаг стоит, записей нет или настройки не загрузились — skip. */
  reminderHint: 'checking' | 'show' | 'skip';
}): EntryStep {
  if (s.first === 'checking') return 'wait';
  if (s.first === 'show') return 'first';
  if (!s.linkHandled) return 'wait';
  if (s.join) return 'join';
  if (s.reminderHint === 'checking') return 'wait';
  return s.reminderHint === 'show' ? 'reminder' : 'done';
}
