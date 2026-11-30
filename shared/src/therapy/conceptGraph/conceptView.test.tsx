// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { defaultConceptView, useConceptView } from './conceptView';

describe('defaultConceptView / useConceptView', () => {
  it('есть режимы — схема, нет — поля', () => {
    expect(defaultConceptView(3)).toBe('graph');
    expect(defaultConceptView(0)).toBe('fields');
  });

  it('вид выбирается при открытии и не прыгает, когда режимы добавляются позже', () => {
    const { result, rerender } = renderHook(({ n }) => useConceptView(n), {
      initialProps: { n: 0 },
    });
    expect(result.current[0]).toBe('fields');
    rerender({ n: 2 });
    expect(result.current[0]).toBe('fields');
    act(() => result.current[1]('graph'));
    expect(result.current[0]).toBe('graph');
    rerender({ n: 0 });
    expect(result.current[0]).toBe('graph');
  });
});
