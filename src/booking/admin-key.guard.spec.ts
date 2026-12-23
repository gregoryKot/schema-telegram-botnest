// Проверка x-admin-key сквозь гвард: 403 всем без верного ключа и след в аудите.
import { ConfigService } from '@nestjs/config';
import { ExecutionContext } from '@nestjs/common';
import { AdminKeyGuard } from './admin-key.guard';
import { AdminKeyRejectedException } from './admin-key.util';

const KEY = 'super-secret-key-0123456789-abcdefghij';

function run(configured: string | undefined, header?: string) {
  const securityLog = { log: jest.fn() };
  const config = { get: () => configured } as unknown as ConfigService;
  const guard = new AdminKeyGuard(config, securityLog as never);
  const context = {
    switchToHttp: () => ({
      getRequest: () => ({
        ip: '203.0.113.7',
        path: '/api/booking/admin/list',
        headers: header === undefined ? {} : { 'x-admin-key': header },
      }),
    }),
  } as unknown as ExecutionContext;
  return { securityLog, call: () => guard.canActivate(context) };
}

describe('AdminKeyGuard', () => {
  it('верный ключ — пропускает, в аудит ничего', () => {
    const { call, securityLog } = run(KEY, KEY);
    expect(call()).toBe(true);
    expect(securityLog.log).not.toHaveBeenCalled();
  });

  it.each([
    ['неверный', KEY, 'x'.repeat(KEY.length), 'mismatch'],
    ['без заголовка', KEY, undefined, 'mismatch'],
    ['env не задан', undefined, '', 'not_configured'],
    ['короткий в env', 'abcd', 'abcd', 'weak_config'],
  ])('%s — 403 и событие с причиной', (_n, configured, header, reason) => {
    const { call, securityLog } = run(configured, header);
    expect(call).toThrow(AdminKeyRejectedException);
    expect(securityLog.log).toHaveBeenCalledWith('admin_key_rejected', {
      ip: '203.0.113.7',
      path: '/api/booking/admin/list',
      reason,
    });
  });

  it('присланный ключ в событие не попадает', () => {
    const { call, securityLog } = run(KEY, 'leaked-guess-value');
    expect(call).toThrow();
    expect(JSON.stringify(securityLog.log.mock.calls)).not.toContain('leaked');
  });
});
