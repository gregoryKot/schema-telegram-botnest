// Согласие на рекламу: по умолчанию нет; дал — видно и в рекламном фильтре
// (ADS_AUDIENCE), отозвал — сразу пропало. Событие — только на смену.
import { ADS_AUDIENCE, AdsConsentService } from './ads-consent.service';

function makeFake() {
  const users = new Map<bigint, { adsConsentAt: Date | null }>([
    [7n, { adsConsentAt: null }],
  ]);
  const matches = (u: { adsConsentAt: Date | null }, w: any) =>
    w.adsConsentAt === null
      ? u.adsConsentAt === null
      : w.adsConsentAt?.not === null
        ? u.adsConsentAt !== null
        : true;
  const prisma = {
    user: {
      findUnique: jest.fn(
        async ({ where }: any) => users.get(where.id) ?? null,
      ),
      updateMany: jest.fn(async ({ where, data }: any) => {
        const u = users.get(where.id);
        if (!u || !matches(u, where)) return { count: 0 };
        Object.assign(u, data);
        return { count: 1 };
      }),
      findMany: jest.fn(async ({ where }: any) =>
        [...users].filter(([, u]) => matches(u, where)).map(([id]) => ({ id })),
      ),
    },
  };
  const analytics = { track: jest.fn().mockResolvedValue(undefined) };
  const svc = new AdsConsentService(prisma as never, analytics as never);
  const audience = async () =>
    (await prisma.user.findMany({ where: ADS_AUDIENCE })).map((r) => r.id);
  return { svc, analytics, users, audience };
}

describe('AdsConsentService', () => {
  it('по умолчанию согласия нет и в рекламный круг не входит', async () => {
    const { svc, audience } = makeFake();
    expect(await svc.isOn(7n)).toBe(false);
    expect(await audience()).toEqual([]);
  });

  it('дал согласие → нашёл: isOn и рекламный круг; дата записана', async () => {
    const { svc, analytics, users, audience } = makeFake();
    await svc.set(7n, true, 'site');
    expect(await svc.isOn(7n)).toBe(true);
    expect(await audience()).toEqual([7n]);
    expect(users.get(7n)!.adsConsentAt).toBeInstanceOf(Date);
    expect(analytics.track).toHaveBeenCalledWith(7n, 'ads_consent', {
      on: true,
      source: 'site',
    });
  });

  it('повтор не переписывает дату и не пишет событие; отзыв убирает из круга', async () => {
    const { svc, analytics, users, audience } = makeFake();
    await svc.set(7n, true, 'bot');
    const at = users.get(7n)!.adsConsentAt;
    await svc.set(7n, true, 'bot');
    expect(users.get(7n)!.adsConsentAt).toBe(at);
    expect(analytics.track).toHaveBeenCalledTimes(1);
    await svc.set(7n, false, 'ad');
    expect(await svc.isOn(7n)).toBe(false);
    expect(await audience()).toEqual([]);
    expect(analytics.track).toHaveBeenLastCalledWith(7n, 'ads_consent', {
      on: false,
      source: 'ad',
    });
  });
});
