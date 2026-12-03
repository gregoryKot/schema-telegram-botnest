import { Equals, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import * as L from '../utils/text-limits';

/**
 * Согласие на ПДн (ч. 1 ст. 9 152-ФЗ) — общее у заявки «Написать» и брони
 * слота: без отметки — 400. Документ — идентификатор принятой редакции
 * (shared/src/booking/leadConsent.ts), сервер пишет его со временем согласия.
 */
export class PdConsentDto {
  @Equals(true)
  pdConsentAccepted!: true;

  @IsString()
  @IsNotEmpty()
  @MaxLength(L.CONSENT_DOC_MAX)
  pdConsentDoc!: string;
}
