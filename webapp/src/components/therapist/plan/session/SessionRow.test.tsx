// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { SessionRow } from './SessionRow';

const rowClass = (text: string) => {
  const item = { id: 1, text, status: 'active', taskId: null, taskDone: null, sourceAddress: null, source: null, rubric: 'goal' };
  const deps = { plan: { busyId: null, pendingLinks: {} }, focusId: null, texts: {}, tr: (ty: string) => ty };
  return render(<SessionRow {...({ item, deps, onRemove: () => {} } as unknown as ComponentProps<typeof SessionRow>)} />)
    .container.querySelector('li')?.className;
};

describe('SessionRow — дела листа равные', () => {
  it('короткое дело и абзац — одна и та же строка, без крупного варианта', () => {
    expect(rowClass('Стул Критика')).toBe('ps-row');
    expect(rowClass('а'.repeat(121))).toBe('ps-row');
  });
});
