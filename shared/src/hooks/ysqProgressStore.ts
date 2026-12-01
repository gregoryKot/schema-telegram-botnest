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
  localStorage.setItem(
    YSQ_PROGRESS_KEY,
    JSON.stringify({ answers, page, ...(synced ? { synced } : {}) }),
  );
  emit(answers.filter((a) => a > 0).length);
}

/** Незаконченного теста больше нет (сдан, начат заново, удалён). */
export function clearYsqProgress(): void {
  localStorage.removeItem(YSQ_PROGRESS_KEY);
  emit(null);
}

/** Локальная копия итога теста (дата прохождения и ответы). */
export function writeYsqResult(
  date: string,
  answers: number[],
  synced = false,
): void {
  localStorage.setItem(
    YSQ_RESULT_KEY,
    JSON.stringify({ date, answers, ...(synced ? { synced } : {}) }),
  );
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
  const v = withSynced(localStorage.getItem(YSQ_PROGRESS_KEY));
  if (v) localStorage.setItem(YSQ_PROGRESS_KEY, v);
}
export function markYsqResultSynced(): void {
  const v = withSynced(localStorage.getItem(YSQ_RESULT_KEY));
  if (v) localStorage.setItem(YSQ_RESULT_KEY, v);
}

export function clearYsqResult(): void {
  localStorage.removeItem(YSQ_RESULT_KEY);
}

/** Итог теста на сервере сохранён или удалён — экранам перечитать профиль. */
export function notifyYsqResultChanged(): void {
  window.dispatchEvent(new Event(YSQ_RESULT_EVENT));
}
