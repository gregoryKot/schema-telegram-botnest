import { BookingStatus } from '@prisma/client';
import { encryptRecord } from '../utils/crypto';
import { BOOKING_SCHEMA } from './booking.schema';
import { isValidTimeZone } from './client-timezone';
import type { BookingAccount, CreateBookingDto } from './booking.types';
import type { BookingPricePath } from './booking-pricing-path';

/**
 * Строка новой брони для INSERT: новая бронь всегда CONFIRMED (HELD больше не
 * создаётся, см. resolveBookingPrice); PII зашифрована.
 */
export function buildBookingData(
  dto: CreateBookingDto,
  opts: BookingPricePath & { cancelToken: string },
  account?: BookingAccount,
) {
  return encryptRecord(
    {
      startsAt: dto.startsAt,
      durationMin: dto.durationMin,
      type: dto.type,
      clientName: dto.clientName,
      clientContact: dto.clientContact,
      clientChannel: dto.clientChannel ?? null,
      message: dto.message ?? null,
      status: BookingStatus.CONFIRMED,
      heldUntil: opts.heldUntil,
      amount: opts.amount,
      currency: opts.currency,
      cancelToken: opts.cancelToken,
      acceptedOfferAt: new Date(),
      pdConsentAt: dto.pdConsentDoc ? new Date() : null,
      pdConsentDoc: dto.pdConsentDoc ?? null,
      source: dto.source ?? null,
      clientTimeZone:
        dto.clientTimeZone && isValidTimeZone(dto.clientTimeZone)
          ? dto.clientTimeZone
          : null,
      // Только клиентская запись из приложения; анонимная форма ключей не несёт.
      ...(account && {
        userId: account.userId,
        clientTelegramId: account.telegramId,
      }),
    },
    BOOKING_SCHEMA,
  );
}
