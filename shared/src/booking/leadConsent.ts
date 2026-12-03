// Согласия заявки «Написать»: идентификаторы документов, которые человек
// принимает отметками. Отдельной редакции у Политики и согласия формы записи
// нет — идентификатор = путь страницы; поменялся текст — меняется и он.
export const LEAD_PRIVACY_DOC = '/privacy';
export const LEAD_PD_CONSENT_DOC = '/booking/consent';

export interface LeadConsentPayload {
  privacyAccepted: true;
  pdConsentAccepted: true;
  privacyDoc: string;
  pdConsentDoc: string;
}

/** Тело согласий для POST /api/booking; null — не стоят обе отметки, отправлять нельзя. */
export function leadConsentPayload(
  policy: boolean,
  pdn: boolean,
): LeadConsentPayload | null {
  if (!policy || !pdn) return null;
  return {
    privacyAccepted: true,
    pdConsentAccepted: true,
    privacyDoc: LEAD_PRIVACY_DOC,
    pdConsentDoc: LEAD_PD_CONSENT_DOC,
  };
}
