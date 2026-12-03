// Права Server-to-Server приложения Zoom. Создание комнат работает и без
// scopes чтения/списка, а /scrub_foreign упирается в 400 код 4711 только на
// боевом прогоне. Живой GET users/me/meetings?page_size=1 — только чтение.
import { requestZoomToken } from '../../booking/zoom-token';
import { checkZoomListAccess, type ZoomListed } from '../../booking/zoom-room';
import { Probe, ProbeResult } from './types';

type Env = Record<string, string | undefined>;
export interface ZoomProbeDeps {
  token: typeof requestZoomToken;
  list: (token: string) => Promise<ZoomListed>;
}

const SCOPES_HINT =
  'в приложении Zoom (marketplace.zoom.us → Scopes) добавить ' +
  'meeting:read:list_meetings:admin, meeting:read:meeting:admin, ' +
  'meeting:update:meeting:admin, meeting:delete:meeting:admin';

/** Вердикт по ответу списка. Чистая функция. */
export function judgeZoomList(r: ZoomListed): ProbeResult {
  if (r.result === 'ok')
    return { ok: true, detail: 'приложение Zoom читает список встреч' };
  const noRights = r.result === 'forbidden' || /код 4711/.test(r.detail ?? '');
  if (noRights)
    return {
      ok: false,
      detail: `нет прав у приложения Zoom (${r.detail ?? 'HTTP 403'}): ${SCOPES_HINT}`,
    };
  return { ok: false, detail: `Zoom не отдал список: ${r.detail ?? r.result}` };
}

export function zoomProbe(
  env: Env = process.env,
  deps: ZoomProbeDeps = { token: requestZoomToken, list: checkZoomListAccess },
): Probe {
  return {
    id: 'zoom',
    title: 'Права приложения Zoom',
    reportInHealth: false,
    retryOnce: true, // живой запрос к api.zoom.us (Probe.retryOnce)
    async run() {
      const accountId = env.ZOOM_ACCOUNT_ID?.trim();
      const clientId = env.ZOOM_CLIENT_ID?.trim();
      const clientSecret = env.ZOOM_CLIENT_SECRET?.trim();
      if (!accountId || !clientId || !clientSecret)
        return { ok: true, detail: 'не настроено' };
      const t = await deps.token({ accountId, clientId, clientSecret });
      if (!t.token)
        return {
          ok: false,
          detail: `Zoom не выдал токен (${t.status ?? 'нет ответа'}): проверить ZOOM_ACCOUNT_ID/CLIENT_ID/CLIENT_SECRET`,
        };
      try {
        return judgeZoomList(await deps.list(t.token));
      } catch (e) {
        return {
          ok: false,
          detail: `Zoom не ответил: ${(e as Error).message?.slice(0, 200) ?? 'ошибка'}`,
        };
      }
    },
  };
}
