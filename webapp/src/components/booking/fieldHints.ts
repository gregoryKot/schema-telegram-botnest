import { CONFIRM_NOTICE_HINT } from './IntroConfirmNotice';
import { CONSENT_HINTS, type BookingConsentKey } from './bookingConsentsModel';

export type InvalidField = 'name' | 'contact' | 'confirmNotice' | BookingConsentKey;
export const FIELD_HINTS: Record<InvalidField, string> = {
  name: 'Как к вам обращаться?',
  contact: 'Укажите, где вам ответить — пришлю подтверждение',
  confirmNotice: CONFIRM_NOTICE_HINT,
  ...CONSENT_HINTS,
};
