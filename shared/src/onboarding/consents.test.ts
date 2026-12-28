import { describe, it, expect } from 'vitest';
import {
  consentsReady,
  CONSENT_VERSION,
  CONSENT_CHECK_LINK,
  CONSENT_CHECK_REST,
  CONSENT_NOT_THERAPY_CHECK,
} from './consents';

describe('consents', () => {
  it('готово только при двух галочках', () => {
    expect(consentsReady(true, true)).toBe(true);
    expect(consentsReady(true, false)).toBe(false);
    expect(consentsReady(false, true)).toBe(false);
    expect(consentsReady(false, false)).toBe(false);
  });
  it('18+ стоит в галочке про самоисследование, а не в согласии на обработку данных', () => {
    expect(CONSENT_CHECK_LINK + CONSENT_CHECK_REST).not.toMatch(/18/);
    expect(CONSENT_NOT_THERAPY_CHECK).toMatch(/18 лет/);
    expect(CONSENT_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
