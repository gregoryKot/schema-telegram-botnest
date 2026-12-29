// Экран сверки входа (S9, аудит 2026-11): какое устройство и когда просило
// вход. Спрашиваем по коду, который человек НАБРАЛ сам и который совпал с
// кодом билета: до этого сервер о билете не спрашиваем и на экран о нём
// ничего не выводим — код из ссылки мог прислать кто угодно.
// Ручка только читает: POST /api/auth/ticket/login-preview → {deviceLabel,
// createdAt} или 404 (мёртвый, чужой по назначению или неизвестный код).
import { fetchWithTimeout } from '../../../../shared/src/api/fetchWithTimeout';
import { useEffect, useRef, useState } from 'react';
import { API_BASE } from '../../utils/apiBase';
import { reportClientError } from '../../api';
import { ApiError } from '../../apiClient';

export type LoginPreview =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; deviceLabel: string | null; createdAt: string }
  | { kind: 'notfound' }
  /** Сеть или сервер (`limited` — попыток было слишком много). По ссылке с кодом подтверждать можно и без подписи устройства. */
  | { kind: 'failed'; limited: boolean };

export function useLoginPreview(
  /** Набранный и совпавший код; `null` — ещё не совпал. */
  code: string | null,
  sessionToken: () => Promise<string | null>,
  /** Номер попытки: сменился — тот же код спрашиваем заново. */
  attempt = 0,
): LoginPreview {
  // Ответ привязан к коду: пока ответа на ЭТОТ код нет — «загрузка».
  const [result, setResult] = useState<{ code: string; attempt: number; state: LoginPreview } | null>(null);
  const token = useRef(sessionToken);
  useEffect(() => { token.current = sessionToken; });

  useEffect(() => {
    if (!code) return;
    let alive = true;
    const setState = (state: LoginPreview) => { if (alive) setResult({ code, attempt, state }); };
    void (async () => {
      try {
        const bearer = await token.current();
        // Имя класса — то, что увидит отчёт (describeFailure): «сессии нет» отличимо от прочих сбоев.
        if (!bearer) throw Object.assign(new Error('no session'), { name: 'NoSession' });
        const res = await fetchWithTimeout(`${API_BASE}/api/auth/ticket/login-preview`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'x-requested-with': 'webapp', Authorization: `Bearer ${bearer}` },
          body: JSON.stringify({ code }),
        });
        if (res.status === 404) { setState({ kind: 'notfound' }); return; }
        if (!res.ok) throw new ApiError(res.status, 'login preview');
        const body = (await res.json()) as { deviceLabel?: unknown; createdAt?: unknown };
        if (typeof body.createdAt !== 'string') throw new SyntaxError('bad body'); // чужая форма — как битое тело
        const deviceLabel = typeof body.deviceLabel === 'string' ? body.deviceLabel : null;
        setState({ kind: 'ok', deviceLabel, createdAt: body.createdAt });
      } catch (e) {
        setState({ kind: 'failed', limited: e instanceof ApiError && e.status === 429 });
        // Сверка не удалась — отчёт наверх (№14): статус или тип сбоя, без кода билета.
        if (alive) reportClientError({ message: 'login preview failed', section: 'login.preview', error: e });
      }
    })();
    return () => { alive = false; };
  }, [code, attempt]);

  if (!code) return { kind: 'idle' };
  return result?.code === code && result.attempt === attempt ? result.state : { kind: 'loading' };
}
