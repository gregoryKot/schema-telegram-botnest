import { describe, it, expect, vi } from 'vitest';
import { enablePressFeedback } from './pressFeedback';

describe('enablePressFeedback', () => {
  it('вешает на документ пассивный touchstart — без него iOS не зажигает :active', () => {
    const add = vi.fn();
    enablePressFeedback({ addEventListener: add } as unknown as Document);
    expect(add).toHaveBeenCalledWith('touchstart', expect.any(Function), { passive: true });
  });
});
