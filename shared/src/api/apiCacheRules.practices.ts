import type { InvalidationTarget } from './apiCache';

// Удаление практики стирает текст и из планов-копий: план, шаг, история, «Мой путь».
export const PRACTICE_DELETE_TARGETS: InvalidationTarget[] = [
  { prefix: '/api/practices?' },
  '/api/plan/pending',
  { prefix: '/api/plan/' },
  { prefix: '/api/plans/history' },
  '/api/journey',
];
