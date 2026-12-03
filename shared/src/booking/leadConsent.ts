// Согласия форм записи (заявка «Написать» и бронь слота): идентификаторы
// документов, которые человек принимает отметками. Отдельной редакции у
// Политики и согласия нет — идентификатор = путь страницы; поменялся текст —
// меняется и он.
export const LEAD_PRIVACY_DOC = '/privacy';
export const LEAD_PD_CONSENT_DOC = '/booking/consent';

/** Согласие на ПДн (ч. 1 ст. 9 152-ФЗ): у заявки и у брони слота одно и то же. */
export interface PdConsentPayload {
  pdConsentAccepted: true;
  pdConsentDoc: string;
}

export interface LeadConsentPayload extends PdConsentPayload {
  privacyAccepted: true;
  privacyDoc: string;
}

/** Тело согласия на ПДн для брони слота; null — отметки нет, отправлять нельзя. */
export function pdConsentPayload(pdn: boolean): PdConsentPayload | null {
  return pdn
    ? { pdConsentAccepted: true, pdConsentDoc: LEAD_PD_CONSENT_DOC }
    : null;
}

/** Тело согласий для POST /api/booking; null — не стоят обе отметки, отправлять нельзя. */
export function leadConsentPayload(
  policy: boolean,
  pdn: boolean,
): LeadConsentPayload | null {
  const pd = pdConsentPayload(pdn);
  if (!policy || !pd) return null;
  return { privacyAccepted: true, privacyDoc: LEAD_PRIVACY_DOC, ...pd };
}
