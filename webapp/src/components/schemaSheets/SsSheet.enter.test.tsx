// @vitest-environment jsdom
import { createRef } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SsSheet } from './SsSheet';

describe('SsSheet: ref диалога и мягкий вход', () => {
  afterEach(async () => { cleanup(); await Promise.resolve(); });

  it('корень получает и data-enter, и dialog.ref', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByRole } = render(
      <SsSheet onBack={() => {}} dialog={{ ref, role: 'dialog', 'aria-modal': true, tabIndex: -1, 'aria-label': 'Лист' }}>x</SsSheet>,
    );
    expect(getByRole('dialog').hasAttribute('data-enter')).toBe(true);
    expect(ref.current).toBe(getByRole('dialog'));
  });
});
