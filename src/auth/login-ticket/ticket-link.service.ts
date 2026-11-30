// Привязка аккаунта мессенджера к существующему (`intent: 'link'`) — тяжёлая
// половина билета: здесь происходит перенос данных, поэтому она отделена от
// жизненного цикла (login-ticket.service.ts) и от входа, где переносить нечего.
//
// Зачем отдельно от входа: у MAX нет входа для сайтов (подпись живёт только в
// мини-аппе), а Google запрещает OAuth во вебвью — отсюда обмен кодами.
//
// Порядок шагов в approve — не косметика, см. комментарий там.
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from '../auth.service';
import { MergeService } from '../merge.service';
import { assertSourceTotp } from '../merge-confirm';
import { TotpService } from '../totp.service';
import { SecurityLogService } from '../security-log.service';
import { LoginTicketService } from './login-ticket.service';
import { claimApproval, loadForApproval } from './ticket-approval';
import type { LinkPreview } from './login-ticket.types';
import * as authPii from '../../utils/auth-provider-crypto';

@Injectable()
export class TicketLinkService {
  private readonly logger = new Logger(TicketLinkService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly merge: MergeService,
    private readonly securityLog: SecurityLogService,
    private readonly tickets: LoginTicketService,
    private readonly totp: TotpService,
  ) {}

  /**
   * Показать, что именно произойдёт, ДО подтверждения.
   *
   * Без него флоу открыт для фишинга: человека уговаривают ввести код.
   */
  async preview(userCode: string, targetUserId: bigint): Promise<LinkPreview> {
    const row = await this.tickets.liveByUserCode(userCode);
    const sameAccount = row.userId === targetUserId;
    const source = row.userId
      ? await this.prisma.authProvider.findFirst({
          where: { userId: row.userId, provider: row.provider },
        })
      : null;
    const { counts, combined, lost, twoFactorLost } =
      sameAccount || !row.userId
        ? { counts: {}, combined: 0, lost: {}, twoFactorLost: false }
        : await this.merge.summarize(row.userId, targetUserId);
    return {
      provider: row.provider,
      displayName: source
        ? authPii.decryptAuthProviderRow(source).displayName
        : null,
      sameAccount,
      summary: counts,
      combined: combined ?? 0,
      lost,
      twoFactorLost,
    };
  }

  /** Человек подтвердил: здесь перенос. `repeat` — он уже подтверждал. */
  async approve(
    userCode: string,
    targetUserId: bigint,
    ip?: string,
    viaTelegramId?: bigint,
    sourceCode?: string,
  ): Promise<{ merged: boolean; repeat?: true }> {
    const row = await loadForApproval(
      { prisma: this.prisma, tickets: this.tickets },
      userCode,
      { userId: targetUserId, intent: 'link', via: viaTelegramId },
    );
    if (!row) return { merged: false, repeat: true };
    // Б1 аудита 11-29: источник с 2FA — только по его коду, до захвата строки.
    if (row.userId && row.userId !== targetUserId)
      await assertSourceTotp(this.totp, row.userId, sourceCode);
    // Источник запоминаем до записи: дальше хозяин строки меняется. Тот же
    // аккаунт (sameAccount) — переносить нечего.
    const sourceUserId = row.userId;
    const sameAccount = sourceUserId === null || sourceUserId === targetUserId;

    // Хозяина строки меняем ДО merge: иначе merge снесёт её вместе с источником.
    // Захват атомарный: повтор или параллельный тап возвращается здесь.
    const claim = await claimApproval(
      this.prisma,
      row,
      targetUserId,
      sameAccount ? {} : { userId: targetUserId },
    );
    if (claim === 'repeat') return { merged: false, repeat: true };
    if (sameAccount) return { merged: false };

    const source = await this.prisma.authProvider.findFirst({
      where: { userId: sourceUserId, provider: row.provider },
    });

    try {
      await this.merge.merge(sourceUserId, targetUserId);
    } catch (err) {
      // Строка уже сменила хозяина — оставлять её годной нельзя.
      await this.prisma.loginTicket.delete({ where: { id: row.id } });
      this.logger.error(
        `ticket merge ${sourceUserId} → ${targetUserId} failed: ${(err as Error).message}`,
        (err as Error).stack,
      );
      throw new BadRequestException(
        'Не удалось объединить аккаунты. Админ уведомлён — попробовать позже.',
      );
    }

    if (source) {
      await this.auth.linkProviderToUser(
        targetUserId,
        row.provider,
        source.providerId,
      );
    }
    this.securityLog.log('merge_confirmed', {
      target: targetUserId,
      source: sourceUserId,
      provider: row.provider,
      ip,
    });
    return { merged: true };
  }
}
