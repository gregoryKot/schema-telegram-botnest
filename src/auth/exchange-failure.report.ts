// Отказ обмена подписи мессенджера на сессию → messenger_launch_failed (пара к messenger_launch).
// userId = null, в meta только площадка, платформа и причина: ни ошибки, ни IP, ни initData.
import { AlertThrottle } from '../utils/alert-throttle';
import {
  classifyInitDataFailure,
  type InitDataFailureKind,
} from '../api/initdata-alert';
import {
  normalizeLaunchPlatform,
  type LaunchHost,
  type LaunchPlatform,
} from '../analytics/launch-platforms.constants';
import type { AnalyticsService } from '../analytics/analytics.service';

/** Строк в БД — не больше одной на площадку и IP за 5 минут (то же окно, что
 *  EVENT_THROTTLE в auth-failure.report.ts): окно мессенджера повторяет обмен,
 *  а считать нужно неудачную попытку входа, а не каждый повтор. */
const EVENT_THROTTLE = new AlertThrottle(5 * 60_000);

// type, а не interface: meta уходит в track() как Record<string, unknown>.
export type ExchangeFailureMeta = {
  host: LaunchHost;
  platform: LaunchPlatform;
  reason: InitDataFailureKind;
};

export interface ExchangeFailureSinks {
  /** Запись события; track() аналитики сам не бросает. */
  track: (meta: ExchangeFailureMeta) => void;
  now?: number;
}

/**
 * Вызывается в catch ручки обмена ДО rejectInitData (тот всегда бросает 401).
 * Отказ нашей конфигурации (нет токена бота) сюда не передаётся: это не
 * клиент не смог войти, а мы не настроили вход.
 */
export function reportExchangeFailure(
  err: unknown,
  host: LaunchHost,
  rawPlatform: unknown,
  ip: string | undefined,
  sinks: ExchangeFailureSinks,
): void {
  const now = sinks.now ?? Date.now();
  if (!EVENT_THROTTLE.take(`${host}|${ip ?? 'no-ip'}`, now).allow) return;
  sinks.track({
    host,
    platform: normalizeLaunchPlatform(rawPlatform),
    reason: classifyInitDataFailure(err),
  });
}

/** Сток ручек обмена: строка messenger_launch_failed с userId = null. Имя
 *  события живёт только здесь — контроллеры его не повторяют. */
export function failureSinks(
  analytics: Pick<AnalyticsService, 'track'>,
): ExchangeFailureSinks {
  return {
    track: (meta) =>
      void analytics.track(null, 'messenger_launch_failed', meta),
  };
}
