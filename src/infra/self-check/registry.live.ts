import { Probe } from './types';
import { telegramProbes } from './probe-telegram-polling';
import { calendarProbes } from './probe-google-ics';
import { githubProbes } from './registry.github';
import { dependabotPrsProbe } from './probe-dependabot-prs';
import { backupFreshnessProbe } from './probe-backup-freshness';
import { oauthProbes } from './registry.oauth';
import { deliveryProbes } from './registry.delivery';
import { maxProbe } from './probe-max';
import { maxWebhookProbe } from './probe-max-webhook';
import { indexNowProbe } from './probe-indexnow';
import { searchConsoleProbes } from './probe-search-console';

/** Пробы с живым запросом во внешние площадки — не про нашу БД и конфигурацию. */
export function liveIntegrationProbes(): Probe[] {
  return [
    ...telegramProbes(),
    maxProbe(),
    maxWebhookProbe(),
    ...calendarProbes(),
    ...oauthProbes(),
    ...githubProbes(),
    dependabotPrsProbe(),
    backupFreshnessProbe(),
    ...deliveryProbes(),
    indexNowProbe(),
    ...searchConsoleProbes(),
  ];
}
