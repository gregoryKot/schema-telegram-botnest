// @vitest-environment jsdom
// Кэш стартового режима: запись '1'/'0'.
import { describe, it, expect, beforeEach } from 'vitest';
import { cacheTherapistMode } from './therapistModeCache';
import { THERAPIST_MODE_KEY } from '../../utils/storageKeys';

beforeEach(() => localStorage.clear());

describe('therapistModeCache', () => {
  it('true пишет 1', () => {
    cacheTherapistMode(true);
    expect(localStorage.getItem(THERAPIST_MODE_KEY)).toBe('1');
  });

  it('false пишет 0', () => {
    cacheTherapistMode(false);
    expect(localStorage.getItem(THERAPIST_MODE_KEY)).toBe('0');
  });

});
