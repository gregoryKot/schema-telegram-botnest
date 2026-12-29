import { fetchWithTimeout } from '../../../../shared/src/api/fetchWithTimeout';
import { useAuth } from '../../auth/authContext';
import { ApiError } from '../../apiClient';
import { API_BASE } from '../../utils/apiBase';

// Действие над билетом входа СВОЕЙ сессией этого браузера: refresh-кука из
// редиректа OAuth или ответ POST письма. Ещё не поднята — refresh (общий
// in-flight замок с AuthProvider, второй ротации не будет).
export function useTicketAction() {
  const { getAccessToken, refreshToken } = useAuth();
  const sessionToken = async (): Promise<string | null> =>
    getAccessToken() ?? ((await refreshToken()) ? getAccessToken() : null);

  const call = async (path: 'confirm-login' | 'deny-login', code: string): Promise<boolean> => {
    const token = await sessionToken();
    if (!token) return false; // сессии нет — сервер всё равно отобьёт (JwtAuthGuard)
    const res = await fetchWithTimeout(`${API_BASE}/api/auth/ticket/${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'x-requested-with': 'webapp',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    });
    if (res.status === 429 || res.status >= 500) throw new ApiError(res.status, path); // сбой сервера — не «код не найден»
    if (!res.ok) return false;
    const body = (await res.json()) as { ok?: boolean };
    return body.ok === true;
  };

  return { sessionToken, call };
}
