import { buildProbes } from './registry';
import type { PrismaService } from '../../prisma/prisma.service';

describe('buildProbes', () => {
  it('собирает все пробы с уникальными id', () => {
    const probes = buildProbes({} as unknown as PrismaService);
    const ids = probes.map((p) => p.id);
    expect(ids.sort()).toEqual(
      [
        'alerts',
        'backupFreshness',
        'caldav',
        'clinicalLabels',
        'ciRuns',
        'releaseLag',
        'clientIp',
        'cronLeases',
        'db',
        'dependabotPrs',
        'email',
        'encryptionReadable',
        'googleCalendar',
        'bing-webmaster',
        'google-search-console',
        'indexNow',
        'yandex-webmaster',
        'max',
        'maxWebhook',
        'oauthRedirects',
        'paymentWebhooks',
        'postbox',
        'practiceVk',
        'robokassa',
        'runtimeMode',
        'telegram',
        'telegramPolling',
        'throttleStorage',
        'vkChannel',
        'vkOAuth',
        'webPush',
        'yandexOAuth',
        'zoom',
      ].sort(),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  // Probe.retryOnce (types.ts): повтор — только живым запросам к стороннему
  // хосту. ciRuns и releaseLag в списке нет намеренно: лимит REST GitHub без токена.
  it('повтор после вспышки связи — ровно у проб с живым внешним запросом', () => {
    const retried = buildProbes({} as unknown as PrismaService)
      .filter((p) => p.retryOnce)
      .map((p) => p.id)
      .sort();
    expect(retried).toEqual(
      [
        'backupFreshness',
        'caldav',
        'googleCalendar',
        'bing-webmaster',
        'google-search-console',
        'indexNow',
        'yandex-webmaster',
        'max',
        'maxWebhook',
        'postbox',
        'practiceVk',
        'telegram',
        'vkChannel',
        'vkOAuth',
        'webPush',
        'yandexOAuth',
        'zoom',
      ].sort(),
    );
  });
});
