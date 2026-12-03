import {
  Equals,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { CONTACT_CHANNELS } from '../../booking/contact-channel';
import { PdConsentDto } from '../../booking/pd-consent.dto';
import * as L from '../../utils/text-limits';

// POST /api/booking — публичный (правило №6). Поля @IsOptional НАМЕРЕННО:
// пустое имя/контакт → молчаливый {ok:true}, обязательность проверяет фронт.
// Пределы L.* = `maxLength` полей формы; контроллер их не режет (backend#29).
export class BookingDto extends PdConsentDto {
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

  // Политика (ч. 1 ст. 9 152-ФЗ): без отметки — 400; согласие на ПДн — в PdConsentDto.
  @Equals(true)
  privacyAccepted!: true;

  @IsString()
  @IsNotEmpty()
  @MaxLength(L.CONSENT_DOC_MAX)
  privacyDoc!: string;
}
