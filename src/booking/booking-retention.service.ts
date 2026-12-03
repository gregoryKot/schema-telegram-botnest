import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { pruneClientMeetings } from './client-meeting-release';

// Обезличивание броней по сроку (находка L3 аудита 2026-07-20, решение
// владельца 2026-10-08). У брони нет связи с аккаунтом (`clientTelegramId` не
// записывается: форма записи публичная, контекста входа у POST
// /api/booking/book нет), поэтому удаление аккаунта её не достаёт. Имя,
// контакт и текст запроса лежали бы в БД вечно. Через 12 месяцев после даты
// сессии крон их затирает; сама запись остаётся.
//
// Затираются РОВНО пять полей: clientName, clientContact, message, userId,
// clientTelegramId (после сессии их не читает никто, О4). Остальное —
// дата, тип, статус, согласие с офертой (acceptedOfferAt) и на ПДн (pdConsentAt/Doc), cancelToken,
// calDavUid, source, clientChannel, clientTimeZone, meetingUrl — остаётся:
// это факт записи, а не данные человека. Список не расширять без решения
// владельца: каждое новое поле — потеря учётной информации, которую не вернуть.
//
// Пустая строка вместо шифртекста читается как '' (booking-pii-retention.e2e).
// Затем — комнаты клиентов без живой брони (client-meeting-release.ts). Без
// leader-election (`exempt`): оба шага идемпотентны, наружу ничего не уходит.
export const BOOKING_PII_RETENTION_MONTHS = 12;

function shiftMonthsUtc(date: Date, months: number): Date {
  const shifted = new Date(date.getTime());
  shifted.setUTCMonth(shifted.getUTCMonth() + months);
  return shifted;
}

/**
 * Граница срока: «сейчас минус 12 календарных месяцев» в UTC. Месяцы — честные,
 * не «365 дней»: через високосный год разница в сутки. Побочный эффект
 * `setUTCMonth`: если в целевом месяце нет такого числа (29 февраля минус год),
 * дата переливается вперёд — на 1 марта (см. спек).
 */
export function anonymizeCutoff(now: Date): Date {
  return shiftMonthsUtc(now, -BOOKING_PII_RETENTION_MONTHS);
}

/** Когда у брони выйдет срок: дата сессии плюс 12 месяцев (для отчёта /stats). */
export function anonymizeDueAt(startsAt: Date): Date {
  return shiftMonthsUtc(startsAt, BOOKING_PII_RETENTION_MONTHS);
}

@Injectable()
export class BookingRetentionService {
  private readonly logger = new Logger(BookingRetentionService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('41 4 * * *', { name: 'bookingPiiRetention' })
  async anonymizeOld(now = new Date()): Promise<{ anonymized: number }> {
    try {
      const { count } = await this.prisma.booking.updateMany({
        where: { startsAt: { lt: anonymizeCutoff(now) }, anonymizedAt: null },
        data: {
          clientName: '',
          clientContact: '',
          message: null,
          userId: null,
          clientTelegramId: null,
          anonymizedAt: now,
        },
      });
      if (count > 0) this.logger.log(`ретеншен броней: обезличено ${count}`);
      await pruneClientMeetings(this.prisma, now);
      return { anonymized: count };
    } catch (err) {
      // Ошибка в stdout вторым аргументом: первый уходит админу в DM.
      this.logger.error('booking retention failed', err as Error);
      return { anonymized: 0 };
    }
  }
}
