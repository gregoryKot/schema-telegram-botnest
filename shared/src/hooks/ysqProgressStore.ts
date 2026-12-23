import { readLocal, removeLocal, writeLocal } from '../utils/safeLocalStorage';
import { YSQ_PROGRESS_KEY, YSQ_RESULT_KEY } from './ysqStorageKeys';

// Локальное зеркало YSQ (единственный писатель ключей) и события окну:
// «прогресс изменился» держит карточки под тестом живыми, «итог на сервере
// изменился» — заставляет экраны перечитать профиль. Поле synced — запись уже
// была на сервере (ysqMirrorSync.reconcileYsqMirror).

export const YSQ_PROGRESS_EVENT = 'ysq-progress';
export const YSQ_RESULT_EVENT = 'ysq-result';

function emit(answered: number | null): void {
  window.dispatchEvent(
    new CustomEvent<number | null>(YSQ_PROGRESS_EVENT, { detail: answered }),
  );
}

/** Сохранить прогресс и сообщить экранам, сколько ответов уже есть. */
export function writeYsqProgress(
  answers: number[],
  page: number,
  synced = false,
): void {
  const saved = writeLocal(
    YSQ_PROGRESS_KEY,
    JSON.stringify({ answers, page, ...(synced ? { synced } : {}) }),
  );
  // Квота: прежний черновик устарел и затёр бы на сервере более новые ответы.
  if (!saved) removeLocal(YSQ_PROGRESS_KEY);
  emit(answers.filter((a) => a > 0).length);
}

/** Незаконченного теста больше нет (сдан, начат заново, удалён). */
export function clearYsqProgress(): void {
  removeLocal(YSQ_PROGRESS_KEY);
  emit(null);
}

/** Локальная копия итога теста (дата прохождения и ответы). */
export function writeYsqResult(
  date: string,
  answers: number[],
  synced = false,
): boolean {
  const saved = writeLocal(
    YSQ_RESULT_KEY,
    JSON.stringify({ date, answers, ...(synced ? { synced } : {}) }),
  );
  if (!saved) removeLocal(YSQ_RESULT_KEY); // прежний итог уже неверен
  return saved;
}

function withSynced(raw: string | null): string | null {
  try {
    return raw ? JSON.stringify({ ...JSON.parse(raw), synced: true }) : null;
  } catch {
    return null; // битая запись — отметка не нужна
  }
}

/** Сервер принял прогресс/итог: локальная копия больше не «ещё не залита». */
export function markYsqProgressSynced(): void {
  const v = withSynced(readLocal(YSQ_PROGRESS_KEY));
  if (v) writeLocal(YSQ_PROGRESS_KEY, v);
}
export function markYsqResultSynced(): void {
  const v = withSynced(readLocal(YSQ_RESULT_KEY));
  if (v) writeLocal(YSQ_RESULT_KEY, v);
}

export function clearYsqResult(): void {
  removeLocal(YSQ_RESULT_KEY);
}

/** Итог теста на сервере сохранён или удалён — экранам перечитать профиль. */
export function notifyYsqResultChanged(): void {
  window.dispatchEvent(new Event(YSQ_RESULT_EVENT));
}
