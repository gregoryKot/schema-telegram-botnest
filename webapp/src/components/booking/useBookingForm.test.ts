// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useBookingForm } from './useBookingForm';

describe('useBookingForm', () => {
  it('называет недостающие поля по порядку; отметка знакомства — только когда нужна', () => {
    const { result } = renderHook(() => useBookingForm());
    expect(result.current.missingField(true)).toBe('name');
    act(() => result.current.setName('Аня'));
    expect(result.current.missingField(true)).toBe('contact');
    act(() => result.current.setContact('@anya'));
    expect(result.current.missingField(true)).toBe('confirmNotice');
    expect(result.current.missingField(false)).toBe('offer');
    act(() => result.current.setConsent('offer', true));
    expect(result.current.missingField(false)).toBe('pdn');
    act(() => result.current.setConsent('pdn', true));
    expect(result.current.missingField(false)).toBeNull();
  });

  it('правка другого поля не снимает подсказку, правка своего — снимает', () => {
    const { result } = renderHook(() => useBookingForm());
    act(() => result.current.markInvalid('contact'));
    act(() => result.current.setName('Аня'));
    expect(result.current.invalidField).toBe('contact');
    act(() => result.current.setContact('@anya'));
    expect(result.current.invalidField).toBeNull();
  });
});
