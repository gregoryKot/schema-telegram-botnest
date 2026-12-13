// @vitest-environment jsdom
// Показ пути клиенту в строке статуса «Плана работы»: по умолчанию скрыт, тап переключает; у офлайн-клиента
// (без аккаунта) переключателя нет — показывать некому.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { PathShownToggle } from './PathShownToggle';

const path = (over: Partial<TherapyPath>): TherapyPath => ({
  id: 1, startDate: '2026-11-02', templateId: null, shownToClient: false,
  phases: [], createdAt: '', updatedAt: '', ...over,
});

afterEach(() => cleanup());

describe('PathShownToggle', () => {
  it('скрыт → «Показать» включает; показан → «Скрыть» выключает', () => {
    const onToggle = vi.fn();
    const { rerender } = render(<PathShownToggle path={path({})} offline={false} busy={false} onToggle={onToggle} />);
    expect(screen.getByText('Клиенту путь не виден')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Показать' }));
    expect(onToggle).toHaveBeenLastCalledWith(true);
    rerender(<PathShownToggle path={path({ shownToClient: true })} offline={false} busy={false} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('button', { name: 'Скрыть' }));
    expect(onToggle).toHaveBeenLastCalledWith(false);
  });

  it('офлайн-клиент — переключателя нет', () => {
    const { container } = render(<PathShownToggle path={path({})} offline busy={false} onToggle={vi.fn()} />);
    expect(container.textContent).toBe('');
  });
});
