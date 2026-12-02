// Две отметки записи на консультацию: оферта и согласие на ПДн (ч. 1 ст. 9 152-ФЗ).
export type BookingConsentKey = 'offer' | 'pdn';
export type BookingConsentValue = Record<BookingConsentKey, boolean>;
export const NO_CONSENTS: BookingConsentValue = { offer: false, pdn: false };

export const CONSENT_HINTS: Record<BookingConsentKey, string> = {
  offer: 'Нужно принять условия оферты',
  pdn: 'Нужно согласие на обработку данных',
};

/** Первая неотмеченная галочка (оферта раньше ПДн) или null, когда стоят обе. */
export function missingConsent(v: BookingConsentValue): BookingConsentKey | null {
  if (!v.offer) return 'offer';
  if (!v.pdn) return 'pdn';
  return null;
}
