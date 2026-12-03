// Токен Server-to-Server OAuth Zoom: один запрос для комнат (meeting.service.ts)
// и пробы прав (infra/self-check/probe-zoom.ts).
export interface ZoomCreds {
  accountId: string;
  clientId: string;
  clientSecret: string;
}

export interface ZoomTokenResult {
  token: string | null;
  status: number | null;
  body: string;
}

/** status null — сети нет или таймаут. Не бросает. */
export async function requestZoomToken(c: ZoomCreds): Promise<ZoomTokenResult> {
  const basic = Buffer.from(`${c.clientId}:${c.clientSecret}`).toString(
    'base64',
  );
  try {
    const res = await fetch(
      `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${c.accountId}`,
      {
        method: 'POST',
        headers: { Authorization: `Basic ${basic}` },
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return { token: null, status: res.status, body: body.slice(0, 300) };
    }
    const data = (await res.json()) as { access_token?: string };
    return data.access_token
      ? { token: data.access_token, status: res.status, body: '' }
      : { token: null, status: res.status, body: 'без access_token' };
  } catch (e) {
    return { token: null, status: null, body: (e as Error).message ?? '' };
  }
}
