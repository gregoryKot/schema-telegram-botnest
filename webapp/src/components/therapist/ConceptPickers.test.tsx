// @vitest-environment jsdom
// Карточки выбора вида «Поля»: в покое — выбранное, «Изменить» раскрывает весь перечень.
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConceptPickers as Pickers } from './concept/ConceptPickers';
import { ConceptPaperProvider } from './concept/ConceptPaperProvider';
import type { ClientDetail } from './clientSheetTypes';
import { makeClientDetail, partialConcept } from './clientDetail.test-helpers';

afterEach(() => cleanup());

// Вид сайта, как на вкладке: чипы и группы — детали живой бумаги (SignChip, SignGroup).
const ConceptPickers = (p: Parameters<typeof Pickers>[0]) => <ConceptPaperProvider><Pickers {...p} /></ConceptPaperProvider>;

// «Поля»: в спокойном состоянии — только выбранное; «Изменить» раскрывает весь
// перечень, «Готово» сворачивает обратно.
function selection(schemas: string[], modes: string[]): ClientDetail {
  return makeClientDetail({
    activeSchemaIds: schemas,
    activeModeIds: modes,
    concept: partialConcept({ schemaIds: schemas, modeIds: modes }),
  });
}
const SCHEMAS = ['failure', 'mistrust', 'emotional_deprivation', 'self_sacrifice'];
const MODES = ['punitive_critic', 'vulnerable_child', 'healthy_adult', 'detached_protector'];
const edit = (title: string) => screen.getByRole('button', { name: new RegExp(`Изменить: ${title}`) });

describe('ConceptPickers: только выбранное', () => {
  it('4 схемы и 4 режима выбраны — видны только они, невыбранных нет, чипы режимов — не кнопки', () => {
    render(<ConceptPickers detail={selection(SCHEMAS, MODES)} />);
    expect(screen.getByText('Неуспешность')).toBeTruthy();
    expect(screen.queryByText('Эмоциональная скованность')).toBeNull();
    for (const name of ['Карающий Критик', 'Уязвимый Ребёнок', 'Здоровый Взрослый', 'Отстранённый Защитник']) {
      expect(screen.getAllByText(name)).toHaveLength(1);
    }
    expect(screen.queryByText(/Сердитый Ребёнок/)).toBeNull();
    expect(edit('Актуальные схемы').getAttribute('aria-expanded')).toBe('false');
  });

  it('«Изменить» раскрывает все схемы, кнопка становится «Готово»; клик по чипу зовёт toggleSchemaId; «Готово» сворачивает', () => {
    const detail = selection(SCHEMAS, MODES);
    render(<ConceptPickers detail={detail} />);
    fireEvent.click(edit('Актуальные схемы'));
    expect(screen.getByRole('button', { name: /Готово: Актуальные схемы/ }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Эмоциональная скованность')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Эмоциональная скованность' }));
    expect(detail.toggleSchemaId).toHaveBeenCalledWith('emotional_inhibition');
    fireEvent.click(screen.getByRole('button', { name: /Готово: Актуальные схемы/ }));
    expect(screen.queryByText('Эмоциональная скованность')).toBeNull();
  });

  it('«Изменить» у режимов раскрывает все режимы; клик зовёт toggleModeId', () => {
    const detail = selection(SCHEMAS, MODES);
    render(<ConceptPickers detail={detail} />);
    expect(screen.queryByText(/Сердитый Ребёнок/)).toBeNull();
    fireEvent.click(edit('Карта режимов'));
    fireEvent.click(screen.getByRole('button', { name: /Сердитый Ребёнок/ }));
    expect(detail.toggleModeId).toHaveBeenCalledWith('angry_child');
    expect(screen.getByRole('button', { name: /Готово: Карта режимов/ })).toBeTruthy();
  });

  it('ничего не выбрано — карточек нет; «+ …» из «Коротко» (pick) раскрывает перечень', () => {
    const { rerender } = render(<ConceptPickers detail={selection([], [])} />);
    expect(screen.queryByRole('button', { name: /Изменить: Актуальные схемы/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Изменить: Карта режимов/ })).toBeNull();
    rerender(<ConceptPickers detail={selection([], [])} pick={{ kind: 'schemas', n: 1 }} />);
    expect(screen.getByRole('button', { name: 'Неуспешность' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Сердитый Ребёнок/ })).toBeNull(); // режимы остались без карточки
  });

  it('раскрытый выбор сам не сворачивается: первый выбор из пустого и снятие последнего чипа оставляют перечень под пальцем', () => {
    const open = { kind: 'schemas', n: 1 } as const;
    const { rerender } = render(<ConceptPickers detail={selection([], [])} pick={open} />);
    rerender(<ConceptPickers detail={selection(['failure'], [])} pick={open} />);
    expect(screen.getByRole('button', { name: 'Эмоциональная скованность' })).toBeTruthy();
    rerender(<ConceptPickers detail={selection([], [])} pick={open} />);
    expect(screen.getByRole('button', { name: 'Эмоциональная скованность' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Готово: Актуальные схемы/ })).toBeTruthy();
  });

  it('выбор опустел, пока карточка свёрнута (восстановили версию без схем) — карточка исчезает', () => {
    const { rerender } = render(<ConceptPickers detail={selection(['failure'], [])} />);
    rerender(<ConceptPickers detail={selection([], [])} />);
    expect(screen.queryByRole('button', { name: /Изменить: Актуальные схемы/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Эмоциональная скованность' })).toBeNull();
  });

  it('раскрытый выбор — тихие группы со знаком домена и группы режимов в шапке (SignGroup plain, без листа бумаги), цвет — у выбранного чипа', () => {
    const { container } = render(<ConceptPickers detail={selection(['failure'], ['punitive_critic'])} />);
    fireEvent.click(edit('Актуальные схемы'));
    fireEvent.click(edit('Карта режимов'));
    const groups = Array.from(container.querySelectorAll<HTMLElement>('.sg-group'));
    expect(groups.length).toBeGreaterThan(5); // 5 доменов и группы режимов
    for (const g of groups) {
      expect(g.querySelector('.sg-sign .pp-art')).toBeTruthy();
      expect(g.classList.contains('pp-paper')).toBe(false); // 12 цветных листов подряд — радуга (ревью g11 r1)
    }
    expect(screen.getByRole('button', { name: 'Неуспешность' }).style.getPropertyValue('--h')).not.toBe('');
    expect(screen.getByRole('button', { name: 'Неуспешность' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Неуспешность' }).querySelector('[data-sign="check"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Карающий Критик' }).getAttribute('aria-pressed')).toBe('true');
  });
});
