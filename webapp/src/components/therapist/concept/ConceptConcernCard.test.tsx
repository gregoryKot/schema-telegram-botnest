// @vitest-environment jsdom
// Карточка «Запрос из справочника» вида «Поля»: в покое — только отмеченное, «Изменить» раскрывает
// все статьи вкладки «С чем приходят клиенты»; клик по чипу зовёт toggleConcernId с id статьи.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { buildConcernGuides } from '../../../../../shared/src/schemaTherapy/guide';
import { CONCERN_CARD_HINT, ConceptConcernCard } from './ConceptConcernCard';
import { ConceptPaperProvider } from './ConceptPaperProvider';

afterEach(() => cleanup());

const ALL = buildConcernGuides((a) => a);
const BPD = 'Пограничное расстройство личности';

function show(activeConcernIds: string[]) {
  const toggleConcernId = vi.fn();
  render(
    <ConceptPaperProvider>
      <ConceptConcernCard detail={{ activeConcernIds, toggleConcernId }} />
    </ConceptPaperProvider>,
  );
  return toggleConcernId;
}
const edit = () => fireEvent.click(screen.getByRole('button', { name: 'Изменить: Запрос из справочника' }));

describe('ConceptConcernCard', () => {
  it('ничего не отмечено: одна ссылка; тап раскрывает перечень с пояснением, «Готово» сворачивает обратно в ссылку', async () => {
    show([]);
    expect(screen.queryByText(CONCERN_CARD_HINT)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ запрос из справочника' }));
    expect(screen.getByText(CONCERN_CARD_HINT)).toBeTruthy();
    await screen.findByText(BPD);
    fireEvent.click(screen.getByRole('button', { name: 'Готово: Запрос из справочника' }));
    expect(screen.queryByText(BPD)).toBeNull();
    expect(screen.getByRole('button', { name: '+ запрос из справочника' })).toBeTruthy();
  });

  it('сняли последнюю отметку при правке — перечень остаётся открытым', async () => {
    const card = (ids: string[]) => <ConceptPaperProvider><ConceptConcernCard detail={{ activeConcernIds: ids, toggleConcernId: vi.fn() }} /></ConceptPaperProvider>;
    const { rerender } = render(card(['bpd']));
    edit();
    rerender(card([]));
    expect(await screen.findByText('Работа с парами')).toBeTruthy();
  });

  it('в покое — только отмеченные, по названиям статей', async () => {
    show(['bpd', 'ptsd']);
    expect(await screen.findByText(BPD)).toBeTruthy();
    expect(screen.queryByText(/^Не отмечен/)).toBeNull();
    expect(screen.queryByText('Работа с парами')).toBeNull();
  });

  it('«Изменить» показывает все статьи вкладки; клик по чипу переключает id', async () => {
    const toggle = show(['ptsd']);
    edit();
    await screen.findByText(BPD);
    for (const c of ALL) expect(screen.getByText(c.name)).toBeTruthy();
    fireEvent.click(screen.getByText(BPD));
    expect(toggle).toHaveBeenCalledWith('bpd');
  });

  it('id, которого в справочнике уже нет, не роняет карточку и не рисуется', async () => {
    show(['gone_concern', 'bpd']);
    expect(await screen.findByText(BPD)).toBeTruthy();
    expect(screen.queryByText('gone_concern')).toBeNull();
  });
});
