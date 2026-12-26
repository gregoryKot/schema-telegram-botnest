// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';

const h = vi.hoisted(() => ({
  getPathTemplates: vi.fn(), deletePathTemplate: vi.fn(), trackEvent: vi.fn(), reportClientError: vi.fn(),
}));
vi.mock('../../../../api', () => ({ api: h, reportClientError: h.reportClientError }));

import { PathCreateSheet } from './PathCreateSheet';

const templates = buildPathTemplates((ty) => ty);
const tpl = (id: number, name: string) => ({
  id, name, createdAt: '', updatedAt: '',
  body: { v: 1, phases: [{ name: 'А', weeks: 4, items: [] }] },
});
const onCreate = vi.fn().mockResolvedValue(true);
const renderSheet = () => render(
  <MemoryRouter><PathCreateSheet templates={templates} busy={false} error="" onCreate={onCreate} onClose={() => {}} /></MemoryRouter>,
);

beforeEach(() => { vi.clearAllMocks(); onCreate.mockResolvedValue(true); });

describe('PathOwnTemplates в листе «Собрать путь»', () => {
  it('выбор своего шаблона: создание уходит с ownTemplateId', async () => {
    h.getPathTemplates.mockResolvedValue({ templates: [tpl(5, 'Для тревоги')] });
    renderSheet();
    fireEvent.click(await screen.findByRole('radio', { name: /Для тревоги/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Собрать' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledWith(expect.any(String), { kind: 'own', ownTemplateId: 5 }, 0));
  });

  it('удаление с подтверждением: строка пропала, выбор вернулся на первый встроенный, событие ушло', async () => {
    h.getPathTemplates.mockResolvedValue({ templates: [tpl(5, 'Для тревоги')] });
    h.deletePathTemplate.mockResolvedValue(undefined);
    renderSheet();
    fireEvent.click(await screen.findByRole('radio', { name: /Для тревоги/ }));
    fireEvent.click(screen.getByRole('button', { name: /Удалить шаблон «Для тревоги»/ }));
    expect(h.deletePathTemplate).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(screen.queryByRole('radio', { name: /Для тревоги/ })).toBeNull());
    expect(h.deletePathTemplate).toHaveBeenCalledWith(5);
    expect(h.trackEvent).toHaveBeenCalledWith('therapy_path_template_deleted');
    expect((screen.getAllByRole('radio')[0] as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/Свои шаблоны появятся/)).toBeTruthy();
  });

  it('список не пришёл — короткая строка ошибки, встроенные доступны', async () => {
    h.getPathTemplates.mockRejectedValue(new Error('x'));
    renderSheet();
    await screen.findByText('Свои шаблоны не загрузились');
    expect(screen.getAllByRole('radio').length).toBe(templates.length + 1);
  });
});
