// @vitest-environment jsdom
// «Заметки прежнего вида»: пять прежних разделов — одним свёрнутым блоком, только с текстом.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConceptLegacyNotes } from './ConceptLegacyNotes';
import type { ClientDetail } from '../clientSheetTypes';
import { makeClientDetail } from '../clientDetail.test-helpers';

afterEach(() => cleanup());

const detail = (local: Record<string, string>, patchConcept = vi.fn()): ClientDetail =>
  makeClientDetail({ localConcept: local as never, patchConcept } as never);

describe('ConceptLegacyNotes', () => {
  it('нет старого текста — блока нет', () => {
    const { container } = render(<ConceptLegacyNotes detail={detail({ goals: 'цель', currentProblems: 'проблема', triggers: '  ' })} />);
    expect(container.firstChild).toBeNull();
  });

  it('есть старый текст — блок свёрнут; внутри только заполненные разделы, текст правится', () => {
    const patchConcept = vi.fn();
    render(<ConceptLegacyNotes detail={detail({ triggers: 'Критика', earlyExperience: '' }, patchConcept)} />);
    const toggle = screen.getByRole('button', { name: 'Заметки прежнего вида' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Критика')).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByText('Схемные триггеры')).toBeTruthy();
    expect(screen.queryByText('Ранний дисфункциональный опыт')).toBeNull();
    fireEvent.change(screen.getByDisplayValue('Критика'), { target: { value: 'Критика, отдаление' } });
    expect(patchConcept).toHaveBeenCalledWith({ triggers: 'Критика, отдаление' });
  });

  it('очищенный раздел остаётся под рукой, пока вкладка открыта', () => {
    const { rerender } = render(<ConceptLegacyNotes detail={detail({ triggers: 'Критика' })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Заметки прежнего вида' }));
    rerender(<ConceptLegacyNotes detail={detail({ triggers: '' })} />);
    expect(screen.getByText('Схемные триггеры')).toBeTruthy();
  });
});
