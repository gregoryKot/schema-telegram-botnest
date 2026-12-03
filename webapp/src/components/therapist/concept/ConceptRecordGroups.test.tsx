// @vitest-environment jsdom
// Строка записи схемы или режима в «Полях»: шеврон справа, раскрытие тапом на месте, повторный тап сворачивает.
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RecordGroups } from './ConceptRecordGroups';

const groups = [{ id: 'g1', name: 'Домен', hue: 200, items: [{ id: 'failure', name: 'Неуспешность' }] }];

afterEach(() => cleanup());

describe.each(['schema', 'mode'] as const)('RecordGroups: %s', (kind) => {
  it('строка свёрнута с шевроном; тап раскрывает редактор, повторный — сворачивает', () => {
    render(<RecordGroups kind={kind} groups={groups} preview={() => 'превью'} editor={() => <div>редактор</div>} />);
    const row = screen.getByRole('button', { name: /Неуспешность/ });
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(row.querySelector('.ds-fold-chev')).toBeTruthy();
    expect(row.querySelector('.tcp-rec-text')!.textContent).toBe('превью');
    expect(screen.queryByText('редактор')).toBeNull();

    fireEvent.click(row);
    expect(row.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('редактор')).toBeTruthy();

    fireEvent.click(row);
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('редактор')).toBeNull();
  });
});
