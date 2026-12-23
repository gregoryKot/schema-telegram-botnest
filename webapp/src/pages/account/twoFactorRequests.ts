// Запросы 2FA секции аккаунта: setup, enable, disable — с потолком ожидания.
import { fetchWithTimeout } from '../../../../shared/src/api/fetchWithTimeout';
import { readHumanError } from '../../../../shared/src/api/humanizeError';
import { API_BASE } from '../../utils/apiBase';

export async function postTwoFactor(
  step: 'setup' | 'enable' | 'disable',
  accessToken: string | null,
  fallback: string,
  body?: { code: string },
): Promise<Response> {
  const res = await fetchWithTimeout(`${API_BASE}/api/auth/2fa/${step}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'x-requested-with': 'webapp',
      Authorization: `Bearer ${accessToken}`,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) throw new Error((await readHumanError(res, fallback)).message);
  return res;
}
