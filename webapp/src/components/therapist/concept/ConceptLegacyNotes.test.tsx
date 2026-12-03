// @vitest-environment jsdom
// Вкладка «Заметки»: прежние разделы — только с текстом; очищенный раздел (и вкладка) не исчезает из-под курсора.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { ConceptLegacyNotes } from './ConceptLegacyNotes';
import { useLegacyKeys } from './conceptSections';
import type { ClientDetail } from '../clientSheetTypes';
import { makeClientDetail } from '../clientDetail.test-helpers';

afterEach(() => cleanup());

const detail = (local: Record<string, string>, patchConcept = vi.fn()): ClientDetail =>
  makeClientDetail({ localConcept: local as never, patchConcept } as never);

describe('ConceptLegacyNotes', () => {
  it('нет старого текста — разделов нет (и вкладки «Заметки» нет)', () => {
    const { result } = renderHook(() => useLegacyKeys({ goals: 'цель', currentProblems: 'проблема', triggers: '  ' }));
    expect(result.current).toEqual([]);
  });

  it('только заполненные разделы, текст правится', () => {
    const patchConcept = vi.fn();
    render(<ConceptLegacyNotes detail={detail({ triggers: 'Критика', earlyExperience: '' }, patchConcept)} keys={['triggers']} />);
    expect(screen.getByText('Схемные триггеры')).toBeTruthy();
    expect(screen.queryByText('Ранний дисфункциональный опыт')).toBeNull();
    fireEvent.change(screen.getByDisplayValue('Критика'), { target: { value: 'Критика, отдаление' } });
    expect(patchConcept).toHaveBeenCalledWith({ triggers: 'Критика, отдаление' });
  });

  it('очищенный раздел остаётся под рукой, пока вкладка открыта', () => {
    const { result, rerender } = renderHook(({ v }) => useLegacyKeys(v), { initialProps: { v: { triggers: 'Критика' } as Record<string, string> } });
    expect(result.current).toEqual(['triggers']);
    rerender({ v: { triggers: '' } });
    expect(result.current).toEqual(['triggers']);
  });
});
