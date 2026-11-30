import { describe, expect, it } from 'vitest';
import { isStaleConflict } from './staleConflict';
import { UNWRITABLE_REASON } from './unwritableError';

describe('isStaleConflict', () => {
  it('409 без причины — версия устарела, повторять', () => {
    expect(isStaleConflict({ status: 409 })).toBe(true);
  });

  it('409 «не читается» и прочие ошибки — не повторять', () => {
    expect(isStaleConflict({ status: 409, reason: UNWRITABLE_REASON })).toBe(
      false,
    );
    expect(isStaleConflict({ status: 500 })).toBe(false);
    expect(isStaleConflict(null)).toBe(false);
  });
});
