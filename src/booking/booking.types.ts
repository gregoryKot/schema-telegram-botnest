import type { SessionType } from '@prisma/client';
import type { ContactChannel } from './contact-channel';
import type { Currency } from './price-region';

export interface CreateBookingDto {
  startsAt: Date;
  durationMin: number;
  type: SessionType;
  clientName: string;
  clientContact: string;
  clientChannel?: ContactChannel;
  message?: string;
  /** Client ticked "returning visit" — require an existing personal meeting. */
  returning?: boolean;
  /** Client ticked the public-offer consent checkbox. Required to take payment. */
  acceptedOffer?: boolean;
  /** Принятое согласие на ПДн (идентификатор документа); DTO без него — 400. */
  pdConsentDoc?: string;
  /** Атрибуция лида (страница + referrer). Не PII, хранится открыто. */
  source?: string;
  /** IANA-пояс посетителя из Intl. Невалидный — игнорируется (не 400). */
  clientTimeZone?: string;
  /** Явный выбор валюты; действует только при поясе без места (Р5). */
  currency?: Currency;
}

/**
 * Аккаунт клиента, записавшегося из приложения (client-booking.service.ts).
 * Отдельно от CreateBookingDto намеренно: DTO собирается и из анонимного
 * тела, а этот объект — только из проверенной подписи (C-9).
 */
export interface BookingAccount {
  userId: bigint;
  /** Telegram-адрес аккаунта; null — входа через Telegram нет. */
  telegramId: bigint | null;
}
