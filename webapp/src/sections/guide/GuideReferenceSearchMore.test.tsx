// @vitest-environment jsdom
// Выдача поиска «Справочника»: сразу пять лучших, «Ещё N» раскрывает остальное, новый запрос снова показывает пять.
import { beforeAll, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GuideReference } from './GuideReference';
import { SEARCH_SHOWN } from './guideReferenceSearch';

vi.mock('../../api', () => ({ reportClientError: vi.fn(), api: {
  trackEvent: vi.fn(), getConceptIndex: vi.fn(() => Promise.resolve({ clients: [] })), getTherapyClients: vi.fn(() => Promise.resolve([])),
  getGuideMarks: vi.fn(() => Promise.resolve({ marks: [] })), getTherapyPlan: vi.fn(() => Promise.resolve([])),
} }));

// Тексты справочника — тяжёлый чанк: грузятся до теста, а не в счёт его таймаута.
beforeAll(async () => { await import('../../../../shared/src/schemaTherapy/guide'); }, 60_000);

const rows = (box: HTMLElement) => box.querySelectorAll('.gr-row').length;

describe('поиск в «Справочнике»', () => {
  it('пять лучших → «Ещё N» → все; у нового запроса снова пять', async () => {
    const { container } = render(<MemoryRouter><GuideReference onRetry={() => {}} /></MemoryRouter>);
    const input = await screen.findByLabelText('Найти в справочнике', {}, { timeout: 8000 });
    fireEvent.change(input, { target: { value: 'клиент просит совета' } });
    expect(rows(container)).toBe(SEARCH_SHOWN);
    const more = screen.getByRole('button', { name: /^Ещё \d+$/ });
    const rest = Number((more.textContent ?? '').replace(/\D/g, ''));
    fireEvent.click(more);
    expect(rows(container)).toBe(SEARCH_SHOWN + rest);
    expect(screen.queryByRole('button', { name: /^Ещё \d+$/ })).toBeNull();
    fireEvent.change(input, { target: { value: 'первая сессия' } });
    expect(rows(container)).toBe(SEARCH_SHOWN);
    expect(container.querySelector('.gr-row')?.textContent).toContain('Первая сессия');
  });
});
