import { useCallback, useEffect, useState } from 'react';
import { reportClientError } from '../../../api';
import { NO_CONNECTION_TEXT, isNetworkError } from '../../../../../shared/src/api/humanizeError';

interface Settled<T> { key: string; data: T | null; error: string | null }

/** Загрузка с «Повторить»: «загружается» = ответ ещё не по текущему ключу, поздний ответ по старому не применяется. */
export function useAdminData<T>(load: () => Promise<T>, deps: unknown[]) {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${attempt}|${deps.map(String).join('|')}`;
  useEffect(() => {
    let cancelled = false;
    load().then(
      (data) => { if (!cancelled) setSettled({ key, data, error: null }); },
      (e: unknown) => { if (!cancelled) setSettled({ key, data: null, error: failureText(e) }); },
    );
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const fresh = settled?.key === key ? settled : null;
  return { data: fresh?.data ?? null, error: fresh?.error ?? null, loading: !fresh, retry };
}

// Обрыв сети сервер не видит (ответа не было) — отчёт наверх с клиента, правило №14.
function failureText(e: unknown): string {
  if (isNetworkError(e)) {
    reportClientError({ message: `admin analytics: ${(e as Error).message}`, section: 'admin-analytics' });
    return NO_CONNECTION_TEXT;
  }
  return e instanceof Error ? e.message : 'Не удалось загрузить данные';
}
