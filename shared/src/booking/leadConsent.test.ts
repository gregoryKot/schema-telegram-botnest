import { describe, expect, it } from 'vitest';
import {
  LEAD_PD_CONSENT_DOC,
  LEAD_PRIVACY_DOC,
  leadConsentPayload,
  pdConsentPayload,
} from './leadConsent';

describe('leadConsentPayload', () => {
  it('обе отметки — оба флага и идентификаторы документов', () => {
    expect(leadConsentPayload(true, true)).toEqual({
      privacyAccepted: true,
      pdConsentAccepted: true,
      privacyDoc: LEAD_PRIVACY_DOC,
      pdConsentDoc: LEAD_PD_CONSENT_DOC,
    });
  });

  it('без любой из отметок — null', () => {
    expect(leadConsentPayload(true, false)).toBeNull();
    expect(leadConsentPayload(false, true)).toBeNull();
    expect(leadConsentPayload(false, false)).toBeNull();
  });
});

describe('pdConsentPayload', () => {
  it('отметка ПДн — флаг и идентификатор документа; без неё — null', () => {
    expect(pdConsentPayload(true)).toEqual({
      pdConsentAccepted: true,
      pdConsentDoc: LEAD_PD_CONSENT_DOC,
    });
    expect(pdConsentPayload(false)).toBeNull();
  });
});
