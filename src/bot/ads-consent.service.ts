// Отдельное согласие на рекламные рассылки (ч.1 ст.18 38-ФЗ): согласие на ПДн
// и дисклеймер его не заменяют. По умолчанию нет; дата согласия — доказательство.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AnalyticsService } from '../analytics/analytics.service';

/** Где человек поменял согласие — meta.source события ads_consent. */
export type AdsConsentSource = 'bot' | 'site' | 'ad';
export const ADS_CONSENT_SOURCES: readonly AdsConsentSource[] = [
  'bot',
  'site',
  'ad',
];

/** service — о самом сервисе (не реклама), ads — реклама: только с согласием. */
export const BROADCAST_KINDS = ['service', 'ads'] as const;
export type BroadcastKind = (typeof BROADCAST_KINDS)[number];

/** Фильтр адресатов рекламной рассылки: только давшие согласие. */
export const ADS_AUDIENCE = { adsConsentAt: { not: null } } as const;

@Injectable()
export class AdsConsentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly analytics: AnalyticsService,
  ) {}

  async isOn(userId: bigint): Promise<boolean> {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { adsConsentAt: true },
    });
    return u?.adsConsentAt != null;
  }

  /** Дать или отозвать. Повтор не переписывает дату и не пишет событие. */
  async set(
    userId: bigint,
    on: boolean,
    source: AdsConsentSource,
  ): Promise<void> {
    const r = await this.prisma.user.updateMany({
      where: { id: userId, adsConsentAt: on ? null : { not: null } },
      data: { adsConsentAt: on ? new Date() : null },
    });
    if (r.count > 0)
      void this.analytics.track(userId, 'ads_consent', { on, source });
  }
}
