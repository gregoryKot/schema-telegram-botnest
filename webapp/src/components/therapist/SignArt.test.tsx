// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Sign, type SignKind } from './SignArt';

const KINDS: SignKind[] = ['talk', 'pebbles', 'check', 'layers', 'cluster', 'strokes', 'heart'];

describe('SignArt', () => {
  it.each(KINDS)('знак %s рисует декоративную картинку в строке', (kind) => {
    const { container } = render(<Sign kind={kind} />);
    expect(container.querySelector('.pp-row-art svg')).not.toBeNull();
  });

});
