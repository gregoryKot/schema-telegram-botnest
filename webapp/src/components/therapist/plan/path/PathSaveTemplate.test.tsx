// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { PathSaveTemplate } from './PathSaveTemplate';

const h = vi.hoisted(() => ({
  savePathAsTemplate: vi.fn(),
  trackEvent: vi.fn(),
  reportClientError: vi.fn(),
}));
vi.mock('../../../../api', () => ({ api: h, reportClientError: h.reportClientError }));
// Окно закрывается через историю (Router не поднимаем): goBack сразу зовёт onClose.
vi.mock('../../../../hooks/useHistorySheet', () => ({ useHistorySheet: (onClose: () => void) => () => onClose() }));

const path = (templateId: string | null): TherapyPath => ({
  id: 1, startDate: '2026-01-12', templateId, shownToClient: false, replaceable: true, createdAt: '', updatedAt: '',
  phases: [{ id: 1, position: 0, name: 'Оценка', goal: null, weeks: 4, templatePhaseId: null, startedAt: null, endedAt: null, criteriaDone: [], note: null }],
});

const onClose = vi.fn();
beforeEach(() => vi.clearAllMocks());

describe('PathSaveTemplate', () => {
  it('имя по умолчанию «Мой шаблон»; «Сохранить» шлёт имя и клиента, событие и «Шаблон сохранён»', async () => {
    h.savePathAsTemplate.mockResolvedValue({ id: 1 });
    render(<PathSaveTemplate clientId="7" path={path(null)} onClose={onClose} />);
    const input = screen.getByLabelText('Название шаблона') as HTMLInputElement;
    expect(input.value).toBe('Мой шаблон');
    fireEvent.change(input, { target: { value: '  Для тревоги ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await screen.findByText('Шаблон сохранён');
    expect(h.savePathAsTemplate).toHaveBeenCalledWith('7', 'Для тревоги');
    expect(h.trackEvent).toHaveBeenCalledWith('therapy_path_template_saved', { phases: 1 });
  });

  it('пустое имя не уходит; отказ сервера — строка ошибки, события нет', async () => {
    h.savePathAsTemplate.mockRejectedValue(new Error('boom'));
    render(<PathSaveTemplate clientId="7" path={path(null)} onClose={onClose} />);
    const input = screen.getByLabelText('Название шаблона');
    fireEvent.change(input, { target: { value: '  ' } });
    expect((screen.getByRole('button', { name: 'Сохранить' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(input, { target: { value: 'Имя' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Не удалось сохранить шаблон'));
    expect(h.trackEvent).not.toHaveBeenCalled();
    expect(h.reportClientError).toHaveBeenCalled();
  });

  it('«Отмена» закрывает форму без запроса', () => {
    render(<PathSaveTemplate clientId="7" path={path(null)} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(onClose).toHaveBeenCalled();
    expect(h.savePathAsTemplate).not.toHaveBeenCalled();
  });
});
