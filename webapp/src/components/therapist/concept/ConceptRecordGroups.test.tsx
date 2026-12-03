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

// Группа — бумажная карточка оттенка домена или группы режимов со знаком; с раскрытой записью встаёт на весь ряд (is-open).
describe('RecordGroups: карточка группы', () => {
  const card = () => document.querySelector<HTMLElement>('.tcp-rec-dom')!;
  it('схема: бумага и знак домена; раскрытая запись помечает карточку', () => {
    const g = [{ id: 'autonomy', name: 'Нарушенная автономия', hue: 1, items: [{ id: 'failure', name: 'Неуспешность' }] }];
    render(<RecordGroups kind="schema" groups={g} preview={() => ''} editor={() => <div>редактор</div>} />);
    expect(card().classList.contains('pp-paper')).toBe(true);
    expect(card().style.getPropertyValue('--h')).toBe('70');
    expect(card().querySelector('.tcp-rec-mark svg')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Нарушенная автономия' })).toBeTruthy();
    expect(card().classList.contains('is-open')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /Неуспешность/ }));
    expect(card().classList.contains('is-open')).toBe(true);
  });
  it('режим: бумага группы режимов; неизвестный домен схемы — свой оттенок без знака', () => {
    render(<RecordGroups kind="mode" groups={[{ id: 'critic', name: 'Критикующие', hue: 1, items: [{ id: 'punitive_critic', name: 'Карающий Критик' }] }]} preview={() => ''} editor={() => null} />);
    expect(card().style.getPropertyValue('--h')).toBe('310');
    expect(card().querySelector('.tcp-rec-mark')).toBeTruthy();
    cleanup();
    render(<RecordGroups kind="schema" groups={[{ id: 'x', name: 'Иное', hue: 45, items: [{ id: 'a', name: 'А' }] }]} preview={() => ''} editor={() => null} />);
    expect(card().style.getPropertyValue('--h')).toBe('45');
    expect(card().querySelector('.tcp-rec-mark')).toBeNull();
  });
});
