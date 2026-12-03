import { simple, type Rule } from './apiCacheRules.kit';

// Дневник: список, запись по id («Мой путь») и страницы «Записей» (R6).
export function diaryRules(kind: 'schema' | 'mode' | 'gratitude'): Rule[] {
  const all = [
    { prefix: `/api/diary/${kind}` },
    { prefix: `/api/diary/page/${kind}` },
  ];
  const write = new RegExp(`^/api/diary/${kind}$`);
  const del = new RegExp(`^/api/diary/${kind}/\\d+$`);
  // День с записью идёт в серию (bot.activity-streak.ts) → достижения и
  // insights; запись и удаление пересчитывают задания-серии (diary.controller.ts).
  const derived = [
    '/api/streak',
    '/api/achievements',
    '/api/insights',
    '/api/therapy/tasks',
    '/api/therapy/tasks/history',
  ];
  // Удаление разбора «Что случилось» забирает его вклад из карточки режима.
  const extra = kind === 'mode' ? ['/api/mode-notes'] : [];
  return [
    simple('POST', write, ...all, ...derived),
    simple('DELETE', del, ...all, ...derived, ...extra),
  ];
}
