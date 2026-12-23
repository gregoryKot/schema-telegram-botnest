// Одна механика — один хук: быстрые практики (дыхание/заземление/«Стоп») читают и пишут
// свой счётчик здесь; площадочный api приходит инъекцией.
import { useCallback, useRef, useState } from 'react';
import { useAsyncData } from '../hooks/useAsyncData';
import type { QuickPracticeId } from './quickPractices';

/** Срез api площадки, нужный быстрым практикам. Ссылки обязаны быть
 * стабильными (методы модуля `api`) — они уходят в зависимости эффекта. */
export interface QuickPracticeApi {
  getPracticeSessions: () => Promise<Record<QuickPracticeId, number>>;
  recordPracticeSession: (
    tool: QuickPracticeId,
  ) => Promise<{ ok: true; count: number }>;
}

export interface UseQuickPracticeResult {
  /** Сколько раз пройдена ИМЕННО эта практика. null — ещё грузится/неизвестно
   * (GET упал) — намеренно не 0, чтобы не показать выдуманную цифру (правило
   * «никаких хардкод-заглушек вместо реальных данных»). */
  count: number | null;
  /** Записать прохождение (fire-and-forget); count обновляется значением ИЗ
   * ОТВЕТА сервера (read-after-write), не локальным +1. */
  complete: () => void;
  /** Прохождение в рамках этого открытия практики уже записано. */
  completed: boolean;
}

export function useQuickPractice(
  id: QuickPracticeId,
  api: QuickPracticeApi,
): UseQuickPracticeResult {
  const load = useCallback(
    (): Promise<number | null> =>
      api
        .getPracticeSessions()
        .then((counts) => counts[id])
        .catch((e: unknown) => {
          console.error('getPracticeSessions failed', e); // count = null, не 0
          throw e;
        }),
    [id, api],
  );
  const { data: loaded } = useAsyncData<number | null>(load, null);
  // Ответ POST главнее: GET, доехавший позже записи, не откатывает счётчик.
  const [saved, setSaved] = useState<number | null>(null);
  const count = saved ?? loaded;
  const [completed, setCompleted] = useState(false);
  // Флаг «запрос уже в пути или уже удался» — защита от повторной отправки
  // при повторных вызовах complete() в рамках одного открытия практики.
  const sentRef = useRef(false);

  const complete = useCallback(() => {
    if (sentRef.current) return;
    sentRef.current = true;
    api
      .recordPracticeSession(id)
      .then((res) => {
        setSaved(res.count); // read-after-write: берём число из ответа
        setCompleted(true);
      })
      .catch(() => {
        // Запись не критична — глушим молча, но НЕ выставляем completed:
        // пользователь сможет доделать позже (и повторный вызов сработает,
        // раз sentRef сброшен).
        sentRef.current = false;
      });
  }, [id, api]);

  return { count, complete, completed };
}
