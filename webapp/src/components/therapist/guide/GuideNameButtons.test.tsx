// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GuideNameButtons } from './GuideNameButtons';

const names = (n: number, onClick = () => {}) => Array.from({ length: n }, (_, i) => ({ key: `${i}`, name: `Клиент ${i + 1}`, onClick }));

describe('GuideNameButtons', () => {
  it('до десяти имён — все сразу', () => {
    render(<GuideNameButtons items={names(10)} />);
    expect(screen.getAllByRole('button')).toHaveLength(10);
  });

  it('сотни имён — первые восемь и «Ещё» с остатком; тап раскрывает все', () => {
    const onClick = vi.fn();
    render(<GuideNameButtons items={names(190, onClick)} />);
    expect(screen.getAllByRole('button')).toHaveLength(9);
    fireEvent.click(screen.getByRole('button', { name: 'Ещё 182' }));
    expect(screen.getAllByRole('button')).toHaveLength(190);
    fireEvent.click(screen.getByRole('button', { name: 'Клиент 190' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
