import {
  Equals,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { CONTACT_CHANNELS } from '../../booking/contact-channel';
import * as L from '../../utils/text-limits';

// POST /api/booking — публичный (правило №6). Поля @IsOptional НАМЕРЕННО:
// пустое имя/контакт → молчаливый {ok:true}, обязательность проверяет фронт.
// Пределы L.* = `maxLength` полей формы; контроллер их не режет (backend#29).
export class BookingDto {
  @IsOptional()
  @IsString()
  @MaxLength(L.BOOKING_NAME_MAX)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(L.BOOKING_CONTACT_MAX)
  contact?: string;

  @IsOptional()
  @IsIn(CONTACT_CHANNELS)
  channel?: (typeof CONTACT_CHANNELS)[number];

  @IsOptional()
  @IsString()
  @MaxLength(L.BOOKING_MESSAGE_MAX)
  message?: string;

  // Откуда заявка (страница + referrer): в уведомление и в IntroLead.source (открыто, не PII).
  @IsOptional()
  @IsString()
  @MaxLength(L.BOOKING_SOURCE_MAX)
  source?: string;

  // Согласие (ч. 1 ст. 9 152-ФЗ): без обеих отметок — 400. Документ — идентификатор
  // принятой редакции (shared/src/booking/leadConsent.ts), пишется в IntroLead.
  @Equals(true)
  privacyAccepted!: true;

  @Equals(true)
  pdConsentAccepted!: true;

  @IsString()
  @IsNotEmpty()
  @MaxLength(L.CONSENT_DOC_MAX)
  privacyDoc!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(L.CONSENT_DOC_MAX)
  pdConsentDoc!: string;
}
