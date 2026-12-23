// Экран /account/merge: чей аккаунт и что в нём — с сервера по merge-токену (S20, аудит 2026-11), не из
// адреса. POST /api/auth/merge/preview {token} → {provider, otherDisplay, summary, combined, lost, twoFactorLost}.
// Чужой токен — 403; адрес не читается — его собирает кто угодно.
import { fetchWithTimeout } from '../../../../shared/src/api/fetchWithTimeout';
import { useCallback } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { API_BASE } from '../../utils/apiBase';
import { reportClientError } from '../../api';
import { ApiError } from '../../apiClient';

export interface MergePreview {
  provider: string;
  otherDisplay: string | null;
  summary: Record<string, number>;
  combined: number; // сколько записей объединится с записями текущего аккаунта (R3)
  lost: Record<string, number>; // что удалится без объединения: {Rating: 3} (src/auth/merge-lost.ts)
  twoFactorLost: boolean;
}

export type MergePreviewState =
  | { kind: 'loading' }
  | ({ kind: 'ok' } & MergePreview)
  /** Сеть, чужой или протухший токен — экран говорит нейтрально. */
  | { kind: 'failed' };

const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const positives = (v: unknown): Record<string, number> =>
  Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter((e): e is [string, number] => positive(e[1])));
/** Только известная форма: числа в сводке, строки в именах — иначе `null`. */
export function parseMergePreview(body: unknown): MergePreview | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (typeof b.provider !== 'string' || !b.summary || typeof b.summary !== 'object') return null;
  return {
    provider: b.provider,
    otherDisplay: typeof b.otherDisplay === 'string' && b.otherDisplay ? b.otherDisplay : null,
    summary: positives(b.summary),
    combined: positive(b.combined) ? Math.floor(b.combined) : 0,
    lost: positives(b.lost),
    twoFactorLost: b.twoFactorLost === true,
  };
}

const LOADING: MergePreviewState = { kind: 'loading' };

export function useMergePreview(token: string, accessToken: string | null): MergePreviewState {
  const fetcher = useCallback(async (): Promise<MergePreviewState> => {
    if (!token) return idle<MergePreviewState>();
    try {
      const res = await fetchWithTimeout(`${API_BASE}/api/auth/merge/preview`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'x-requested-with': 'webapp',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) throw new ApiError(res.status, 'merge preview');
      const preview = parseMergePreview(await res.json());
      if (!preview) throw new SyntaxError('merge preview shape'); // чужая форма — как битое тело
      return { kind: 'ok', ...preview };
    } catch (e) {
      // Сеть, отказ сервера, чужая форма — нейтральный текст вместо имён и цифр и отчёт наверх (№14).
      reportClientError({ message: 'merge preview failed', section: 'account.merge', error: e });
      return { kind: 'failed' };
    }
  }, [token, accessToken]);
  // Ответ привязан к токену (resetKey): пока ответа на ЭТОТ токен нет — «загрузка».
  return useAsyncData(fetcher, LOADING, token).data;
}
