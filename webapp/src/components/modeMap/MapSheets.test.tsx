// @vitest-environment jsdom
// Список карт в языке «Бланка случая»: лист на карту, «+ Новая карта» — только если её можно создать.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MapSheets } from './MapSheets';
import { mapEditedLabel } from './mapCardMeta';

const maps = [
  { id: 1, title: 'Режимы Анны', kind: 'personality' as const, updatedAt: '2020-11-27T10:00:00Z' },
  { id: 2, title: 'Ссора', kind: 'couple' as const, updatedAt: 'нет' },
];
afterEach(cleanup);

describe('MapSheets', () => {
  it('лист на карту: тип, название, день правки; выбор зовёт onPick, «Новая карта» — onNew', () => {
    const onPick = vi.fn(); const onNew = vi.fn();
    render(<MapSheets maps={maps} activeId={2} onPick={onPick} onNew={onNew} />);
    const sheets = document.querySelectorAll('.mm2-sheet');
    expect(sheets).toHaveLength(2);
    expect(sheets[0].textContent).toMatch(/Карта режимов.*Режимы Анны.*изменена 27 ноя/);
    expect(sheets[1].getAttribute('aria-current')).toBe('true');
    expect(sheets[1].querySelector('.mm2-sheet-sub')).toBeNull(); // дата не разобрана — не выдумываем
    fireEvent.click(screen.getByText('Режимы Анны'));
    expect(onPick).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByText('Новая карта'));
    expect(onNew).toHaveBeenCalled();
  });

  it('без onNew плитки создания нет; у переименуемой карты вместо названия — поле вызывающего', () => {
    render(<MapSheets maps={maps} activeId={null} onPick={() => {}} editingId={1} renderEdit={m => <input defaultValue={m.title} />} />);
    expect(screen.queryByText('Новая карта')).toBeNull();
    expect(screen.getByDisplayValue('Режимы Анны')).toBeTruthy();
  });

  it('mapEditedLabel: непонятная дата — пустая подпись', () => {
    expect(mapEditedLabel('нет')).toBe('');
  });
});
