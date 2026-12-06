// Офлайн-надёжность оценки потребности — единственная реализация (правило №3).
// Транспорт (authedFetch/trackEvent) приходит снаружи.
import type { StreakData } from '../apiTypes';
import {
  type OutboxItem,
  enqueueRating,
  flushRatingOutbox,
} from '../utils/ratingOutbox';
import type { ClientErrorPayload } from './clientErrorReport';
import { todayStr } from '../utils/format';
import { trackEntryDeleted } from '../analytics/trackEntryDeleted';

export type SaveRatingResult = {
  ok: boolean;
  allDone: boolean;
  streak?: StreakData;
  /** Сервер не принял — оценка ждёт в outbox (QA B-З9: экран молчал, что она не ушла). */
  queued?: boolean;
};

// Статус ответа сервера (не сетевая ошибка): отличает «ответил 4xx» от «ответа не было».
export class HttpStatusError extends Error {
  status: number;
  constructor(status: number) {
    super(`API error: ${status}`);
    this.status = status;
  }
}

// Отказ, который пройдёт сам: 401 — сессию перевыпустят при следующем входе,
// 408 — таймаут, 429 — лимит отпустит. Такая оценка ждёт в очереди, как при
// сбое сети; прочие 4xx не пройдут и при повторе — экран откатывает плитку
// (аудит 2026-11, E4), а выгрузка очереди снимает оценку с отчётом наверх.
const RETRY_LATER = new Set([401, 408, 429]);
const isPermanent = (err: unknown): err is HttpStatusError =>
  err instanceof HttpStatusError &&
  err.status >= 400 &&
  err.status < 500 &&
  !RETRY_LATER.has(err.status);

export function createRatingApi(
  authedFetch: (path: string, init: RequestInit) => Promise<Response>,
  trackEvent: (name: string, meta?: Record<string, unknown>) => void,
  reportError: (p: ClientErrorPayload) => void,
) {
  // value 0 в очереди — «убрать оценку» (DELETE строки дня, повтор не ошибка).
  async function rawSaveRating(item: OutboxItem): Promise<SaveRatingResult> {
    const { needId, date } = item;
    const res =
      item.value > 0
        ? await authedFetch('/api/rating', {
            method: 'POST',
            body: JSON.stringify(item),
          })
        : await authedFetch('/api/rating', {
            method: 'DELETE',
            body: JSON.stringify({ needId, date }),
          });
    if (!res.ok) throw new HttpStatusError(res.status);
    if (item.value <= 0) return { ok: true, allDone: false };
    return res.json() as Promise<SaveRatingResult>;
  }

  return {
    /** value 0 — убрать оценку дня; без сети удаление ждёт в той же очереди. */
    saveRating: async (
      needId: string,
      value: number,
      date?: string,
    ): Promise<SaveRatingResult> => {
      // Дата фиксируется здесь: если уйдёт в outbox, сервер должен записать
      // «сегодня по мнению юзера сейчас», а не «сегодня в момент флаша».
      const dt = date ?? todayStr();
      const item: OutboxItem = { needId, value, date: dt };
      try {
        return await rawSaveRating(item);
      } catch (err) {
        // Сеть/таймаут/5xx/401/408/429 — в outbox с ответом-успехом (upsert идемпотентен).
        // Прочие 4xx и недоступное хранилище — бросок: оценка нигде не сохранена.
        if (isPermanent(err) || !enqueueRating(item)) throw err;
        return { ok: true, allDone: false, queued: true };
      }
    },
    // Отправляет отложенные оценки (../utils/ratingOutbox.ts); зовётся на старте.
    flushOutbox: () =>
      flushRatingOutbox(
        // Удаление из очереди считается после успеха (онлайн — экран, при !queued).
        (item) =>
          rawSaveRating(item).then(() => {
            if (item.value === 0) trackEntryDeleted({ trackEvent }, 'rating');
          }),
        (count) => trackEvent('outbox_flush', { count }),
        // Отказ насовсем снимает оценку; потеря данных видна админу (№14).
        (item, err) => {
          if (!isPermanent(err)) return false;
          const what = `needId=${item.needId}, ${item.date}`;
          reportError({
            section: 'rating_outbox',
            message: `оценка снята с очереди (${what})`,
            error: err,
          });
          return true;
        },
      ),
  };
}
