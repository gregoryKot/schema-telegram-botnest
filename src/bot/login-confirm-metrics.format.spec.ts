// Блок «Сверка входа» (/stats): пустая БД — одна строка без нулей и NaN (№8);
// «бросили» = открыли минус все исходы и не уходит в минус.
import {
  abandonedConfirms,
  formatLoginConfirm,
  type LoginConfirmMetrics,
} from './login-confirm-metrics.format';
import { loadLoginConfirm } from './login-confirm-metrics';

const m = (over: Partial<LoginConfirmMetrics> = {}): LoginConfirmMetrics => ({
  opened: 0,
  confirmed: 0,
  denied: 0,
  notFound: 0,
  ...over,
});

describe('formatLoginConfirm', () => {
  it('чистая БД — одна безличная строка, без нулей и NaN', () => {
    const text = formatLoginConfirm(m());
    expect(text).toContain('не открывали');
    expect(text).not.toMatch(/NaN|undefined|:\s*0\b/);
  });

  it('обычная неделя — открыли, впустили, тупик и брошенные', () => {
    const text = formatLoginConfirm(
      m({ opened: 12, confirmed: 7, denied: 1, notFound: 2 }),
    );
    expect(text).toContain('Открыли сверку входа: 12 раз');
    expect(text).toContain('Впустили: 7');
    expect(text).toContain('«это не я»: 1');
    expect(text).toContain('«код не найден»: 2');
    expect(text).toContain('Бросили, ничего не нажав: 2');
  });

  it('нулевые исходы не печатаются', () => {
    const text = formatLoginConfirm(m({ opened: 3, confirmed: 3 }));
    expect(text).not.toMatch(/это не я|не найден|Бросили/);
  });
});

describe('abandonedConfirms', () => {
  it('исходов больше открытий (событие открытия потерялось) — ноль, не минус', () => {
    expect(abandonedConfirms(m({ opened: 1, confirmed: 2 }))).toBe(0);
  });
});

describe('loadLoginConfirm', () => {
  it('открытия — по имени, исходы — по meta.outcome за неделю', async () => {
    const count = jest.fn(
      ({ where }: { where: { name: string; meta?: { equals: string } } }) =>
        Promise.resolve(
          where.name === 'login_confirm_open'
            ? 10
            : { confirmed: 6, denied: 1, notfound: 2 }[where.meta!.equals]!,
        ),
    );
    const prisma = { analyticsEvent: { count } } as never;
    await expect(loadLoginConfirm(prisma)).resolves.toEqual({
      opened: 10,
      confirmed: 6,
      denied: 1,
      notFound: 2,
    });
    expect(count).toHaveBeenCalledTimes(4);
    const wheres = count.mock.calls.map((c) => c[0].where);
    expect(wheres[1]).toMatchObject({
      name: 'login_confirm_result',
      meta: { path: ['outcome'], equals: 'confirmed' },
    });
    expect(wheres[3].meta).toEqual({ path: ['outcome'], equals: 'notfound' });
  });
});
