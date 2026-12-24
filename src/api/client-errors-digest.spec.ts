// Сводка отчётов фронтенда владельцу (аудит 2026-11, S13): одним DM и не чаще
// раза в час. С 2026-12-06 будит только «наша сторона», и подробно.
import { Logger } from '@nestjs/common';
import type { Request } from 'express';
import { notifyAdminWithFallback } from '../utils/admin-alert';
import type { AnalyticsService } from '../analytics/analytics.service';
import { ClientErrorDigest, DIGEST_PERIOD_MS } from './client-errors-digest';
import {
  MAX_SHOWN,
  type ClientErrorReport,
} from './client-errors-digest.format';
import { ClientErrorsController } from './client-errors.controller';
import type { ClientErrorSection } from '../utils/client-error-section';

jest.mock('../utils/admin-alert', () => ({
  notifyAdminWithFallback: jest.fn().mockResolvedValue(undefined),
}));

const AT = new Date('2026-12-06T09:05:00Z'); // 12:05 МСК

const ours = (
  message: string,
  section: ClientErrorSection = 'cabinet',
): ClientErrorReport => ({
  section,
  side: { ours: true, cause: 'http5xx', status: 500 },
  entry: {
    rawSection: 'therapist.modeMap',
    message,
    frame: 'at useCustomModes (/assets/index-abc.js:1:2345)',
    path: '/cabinet',
    source: 'webapp',
    at: AT,
  },
});

const network: ClientErrorReport = {
  section: 'today',
  side: { ours: false, cause: 'network' },
  entry: { message: 'today: network', source: 'webapp', at: AT },
};

describe('ClientErrorDigest', () => {
  let send: jest.Mock;
  let digest: ClientErrorDigest;
  const texts = () => send.mock.calls.map((c) => String(c[0]));

  beforeEach(() => {
    jest.useFakeTimers();
    send = jest.fn().mockResolvedValue(undefined);
    digest = new ClientErrorDigest(send);
  });

  afterEach(() => jest.useRealTimers());

  it('обрывы сети за час — личка молчит', () => {
    for (let i = 0; i < 30; i++) digest.note(network);
    jest.advanceTimersByTime(DIGEST_PERIOD_MS);
    expect(send.mock.calls).toEqual([]);
  });

  it('наш сбой — одна сводка в конце часа с текстом, местом, страницей и временем', () => {
    digest.note(ours('custom modes load failed: HTTP 500'));
    digest.note(network);
    jest.advanceTimersByTime(DIGEST_PERIOD_MS - 1);
    expect(send.mock.calls).toEqual([]);
    jest.advanceTimersByTime(1);
    expect(texts()).toHaveLength(1);
    const [text] = texts();
    expect(text).toContain('Сбой на нашей стороне: 1 за час.');
    expect(text).toContain('1) Кабинет (therapist.modeMap) — HTTP 500');
    expect(text).toContain('Текст: custom modes load failed: HTTP 500');
    expect(text).toContain('Место: at useCustomModes');
    expect(text).toContain('Страница: /cabinet · сайт · 12:05 МСК');
    expect(text).toContain(
      'Не наша сторона за тот же час: 1 (обрыв сети у пользователя — 1).',
    );
  });

  it('одинаковые отчёты склеены в ×N, сверх лимита — числом', () => {
    for (let i = 0; i < 3; i++) digest.note(ours('same'));
    for (let i = 0; i < MAX_SHOWN + 2; i++) digest.note(ours(`boom ${i}`));
    jest.advanceTimersByTime(DIGEST_PERIOD_MS);
    const [text] = texts();
    expect(text).toContain(`: ${MAX_SHOWN + 5} за час.`);
    expect(text).toMatch(/1\) .*\n.*\n.*\n.*, ×3/);
    expect(text).not.toContain(`${MAX_SHOWN + 1}) `);
    expect(text).toContain('Ещё отчётов: 3 — в логах (ClientError).');
  });

  it('сводка влезает в одно сообщение Telegram при самых длинных полях', () => {
    const long = 'я'.repeat(400);
    for (let i = 0; i < 20; i++) {
      const r = ours(`${i}${long}`);
      digest.note({
        ...r,
        entry: { ...r.entry, component: long, frame: long },
      });
    }
    jest.advanceTimersByTime(DIGEST_PERIOD_MS);
    expect(texts()[0].length).toBeLessThanOrEqual(4000);
  });

  it('после сводки окно чистое: следующий час считает заново', () => {
    digest.note(ours('a'));
    jest.advanceTimersByTime(DIGEST_PERIOD_MS);
    digest.note(network);
    jest.advanceTimersByTime(DIGEST_PERIOD_MS);
    expect(texts()).toEqual([expect.stringContaining('1 за час')]);
  });

  it('сбой доставки не роняет процесс, а пишется warn', async () => {
    send.mockRejectedValue(new Error('telegram down'));
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    digest.note(ours('a'));
    jest.advanceTimersByTime(DIGEST_PERIOD_MS);
    await Promise.resolve();
    await Promise.resolve();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('telegram down'));
    warn.mockRestore();
  });
});

// Шов: настоящий контроллер → классификатор → сводка → граница notify (сеть).
describe('POST /api/client-errors → личка владельца', () => {
  const notify = notifyAdminWithFallback as jest.Mock;
  let controller: ClientErrorsController;
  let ip = 0;
  const post = (body: Parameters<ClientErrorsController['report']>[0]) =>
    controller.report(body, { ip: `10.1.0.${++ip}` } as Request);

  beforeEach(() => {
    jest.useFakeTimers({ now: AT });
    notify.mockClear();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const track = jest.fn().mockResolvedValue(undefined);
    controller = new ClientErrorsController({
      track,
    } as unknown as AnalyticsService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('один обрыв сети у пользователя не будит', () => {
    post({
      message: 'therapist.tasks: client task digests load failed: network',
      section: 'therapist.tasks',
      source: 'webapp',
    });
    jest.advanceTimersByTime(DIGEST_PERIOD_MS);
    expect(notify.mock.calls).toEqual([]);
  });

  it('краш рендера приходит с очищенным текстом и местом, без секрета из адреса', () => {
    post({
      message: "Cannot read properties of undefined (reading 'x')",
      section: 'Кабинет',
      source: 'webapp',
      stack:
        'TypeError: Cannot read properties\n    at Card (https://schemehappens.ru/assets/c.js:3:9)',
      url: 'https://schemehappens.ru/cabinet/clients/clx9k2m4n0000abcdefghijk#tgWebAppData=secret',
    });
    jest.advanceTimersByTime(DIGEST_PERIOD_MS);
    expect(notify.mock.calls).toHaveLength(1);
    const text = String(notify.mock.calls[0][0]);
    expect(text).toContain('краш интерфейса');
    expect(text).toContain(
      "Текст: Cannot read properties of undefined (reading 'x')",
    );
    expect(text).toContain('Место: at Card (/assets/c․js:3:9)');
    expect(text).toContain('Страница: /cabinet/clients/:id');
    expect(text).not.toContain('secret');
    expect(text).not.toContain('schemehappens.ru');
  });
});
