// Поддельный fetch для клиентов внешних площадок: ответ — по первому
// подходящему маршруту (подстрока URL), нет маршрута — 599 без тела.
export type FakeRoute = [match: string, status: number, body: unknown];
type Calls = { mock: { calls: [string, RequestInit?][] } };

export function fakeFetch(routes: FakeRoute[]): typeof fetch & Calls {
  const f = jest.fn(async (url: string, _init?: RequestInit) => {
    const hit = routes.find(([m]) => url.includes(m));
    if (!hit) return new Response('', { status: 599 });
    const [, status, body] = hit;
    return new Response(
      typeof body === 'string' ? body : JSON.stringify(body),
      { status },
    );
  });
  return f;
}

export const calls = (f: Calls): string[] => f.mock.calls.map((c) => c[0]);
