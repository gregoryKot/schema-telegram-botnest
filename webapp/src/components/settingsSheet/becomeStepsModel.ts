// Состояния шагов заявки специалиста по статусу с сервера (BecomeSteps.tsx).
export type StepState = 'todo' | 'now' | 'done' | 'fail';

/** Состояния трёх шагов по статусу заявки (null — заявки нет). */
export function stepStates(status: string | null | undefined): StepState[] {
  if (status === 'pending') return ['done', 'now', 'todo'];
  if (status === 'approved') return ['done', 'done', 'now'];
  if (status === 'rejected') return ['fail', 'todo', 'todo'];
  return ['now', 'todo', 'todo'];
}
