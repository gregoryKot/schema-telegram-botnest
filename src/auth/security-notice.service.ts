// Уведомление владельцу аккаунта о событии безопасности (S11/S12, аудит
// 2026-11). Каналы — существующие, новых не заводим:
//   - письмо через EmailService, если к аккаунту привязана почта;
//   - очередь (`security_notice`, без тихих часов): строка на каждый канал —
//     push, Telegram, MAX (bot/notify-channel.pinned.ts).
// Без каналов — только строка журнала безопасности у вызывающего. Не бросает.
// Отвязанная почта тоже получает письмо (S12): иного сигнала у владельца нет.
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { normalizeAddressForm } from '../notification/address-form';
import { EmailService } from './email.service';
import { loadSendSettings } from '../bot/send-settings.load';
import { reachableChannels } from '../bot/notify-channel.pinned';
import {
  securityNoticeText,
  type SecurityNotice,
} from './security-notice.texts';

@Injectable()
export class SecurityNoticeService {
  private readonly logger = new Logger(SecurityNoticeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly notifications: NotificationService,
  ) {}

  /** Fire-and-forget: ответ на запрос не ждёт почты и очереди. */
  notify(userId: bigint, notice: SecurityNotice, alsoTo: string[] = []): void {
    this.deliver(userId, notice, alsoTo).catch((err: Error) =>
      this.logger.warn(
        `уведомление ${notice.kind} для ${userId} не ушло: ${err.message}`,
      ),
    );
  }

  linked(userId: bigint, provider: string): void {
    this.notify(userId, { kind: 'provider_linked', provider });
  }

  /** Адреса почтового входа — читать ДО отвязки; сбой чтения не мешает ей. */
  async emailAddresses(userId: bigint): Promise<string[]> {
    const rows = await this.prisma.authProvider
      .findMany({
        where: { userId, provider: 'email' },
        select: { providerId: true },
      })
      .catch((): { providerId: string }[] => []);
    return rows.map((r) => r.providerId);
  }

  /** `alsoTo` — адреса, которых у аккаунта уже нет (отвязанная почта). */
  async deliver(
    userId: bigint,
    notice: SecurityNotice,
    alsoTo: string[] = [],
  ): Promise<void> {
    const [user, mail, settings] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { addressForm: true },
      }),
      // providerId почтового входа — сам адрес (нижний регистр), по нему лукап.
      this.prisma.authProvider.findFirst({
        where: { userId, provider: 'email' },
        select: { providerId: true },
        orderBy: { id: 'desc' },
      }),
      loadSendSettings(this.prisma, [userId]),
    ]);
    const jobs: Promise<unknown>[] = [];
    const to = new Set([...(mail ? [mail.providerId] : []), ...alsoTo]);
    if (to.size > 0) {
      const form = normalizeAddressForm(user?.addressForm);
      const { subject, body } = securityNoticeText(notice, form);
      for (const addr of to) jobs.push(this.email.send(addr, subject, body));
    }
    const route = settings.get(String(userId));
    for (const via of route ? reachableChannels(route) : []) {
      const row = { ...notice, via };
      jobs.push(
        this.notifications.schedule(userId, 'security_notice', new Date(), row),
      );
    }
    await Promise.all(jobs);
  }
}
