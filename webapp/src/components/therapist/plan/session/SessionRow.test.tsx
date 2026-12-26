// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { SessionRow } from './SessionRow';

const row = (text: string) => {
  const item = { id: 1, text, status: 'active', taskId: null, taskDone: null, sourceAddress: null, source: null, rubric: 'goal' };
  const deps = { plan: { busyId: null, pendingLinks: {} }, focusId: null, texts: {}, tr: (ty: string) => ty };
  return render(<SessionRow {...({ item, deps, big: true, onRemove: () => {} } as unknown as ComponentProps<typeof SessionRow>)} />);
};

describe('SessionRow — крупный кегль первого дела', () => {
  it('короткое дело — крупно', () => {
    expect(row('Стул Критика').container.querySelector('li')?.className).toContain('is-big');
  });
  it('абзац — обычным кеглем', () => {
    expect(row('а'.repeat(121)).container.querySelector('li')?.className).not.toContain('is-big');
  });
});
