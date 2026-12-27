import { isRecord, parseJsonAs } from '../utils/localJson';
import { readLocal, removeLocal, writeLocal } from '../utils/safeLocalStorage';
import { YSQ_PROGRESS_KEY, YSQ_RESULT_KEY } from './ysqStorageKeys';

// Локальное зеркало YSQ (единственный писатель ключей) и события окну:
// «прогресс изменился» держит карточки под тестом живыми, «итог на сервере
// изменился» — заставляет экраны перечитать профиль. Поле synced — видел ли
// запись сервер, fresh — тест начат заново (читает оба ysqUnsynced).

export const YSQ_PROGRESS_EVENT = 'ysq-progress';
export const YSQ_RESULT_EVENT = 'ysq-result';

function emit(answered: number | null): void {
  window.dispatchEvent(
    new CustomEvent<number | null>(YSQ_PROGRESS_EVENT, { detail: answered }),
  );
}

/** Сохранить прогресс и сообщить экранам, сколько ответов уже есть. fresh держится, пока прогресс не залит. */
export function writeYsqProgress(
  answers: number[],
  page: number,
  synced = false,
  fresh = false,
): void {
  const prev = parseJsonAs(readLocal(YSQ_PROGRESS_KEY), isRecord, null);
  const isFresh = !synced && (fresh || prev?.fresh === true);
  const saved = writeLocal(
    YSQ_PROGRESS_KEY,
    JSON.stringify({
      answers,
      page,
      synced,
      ...(synced ? {} : { at: Date.now() }),
      ...(isFresh ? { fresh: true } : {}),
    }),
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
    JSON.stringify({ date, answers, synced }),
  );
  if (!saved) removeLocal(YSQ_RESULT_KEY); // прежний итог уже неверен
  return saved;
}

/** Отметка — только если на устройстве лежит ровно отправленное: ответ, данный
 *  во время отправки, сервер ещё не видел. */
function withSynced(raw: string | null, sent: number[]): string | null {
  const saved = parseJsonAs(raw, isRecord, null);
  return saved && JSON.stringify(saved.answers) === JSON.stringify(sent)
    ? JSON.stringify({ ...saved, synced: true, fresh: undefined })
    : null;
}

/** Сервер принял прогресс/итог: локальная копия больше не «ещё не залита». */
export function markYsqProgressSynced(sent: number[]): void {
  const v = withSynced(readLocal(YSQ_PROGRESS_KEY), sent);
  if (v) writeLocal(YSQ_PROGRESS_KEY, v);
}
export function markYsqResultSynced(sent: number[]): void {
  const v = withSynced(readLocal(YSQ_RESULT_KEY), sent);
  if (v) writeLocal(YSQ_RESULT_KEY, v);
}

export function clearYsqResult(): void {
  removeLocal(YSQ_RESULT_KEY);
}

/** Итог теста на сервере сохранён или удалён — экранам перечитать профиль. */
export function notifyYsqResultChanged(): void {
  window.dispatchEvent(new Event(YSQ_RESULT_EVENT));
}
