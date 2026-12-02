// @vitest-environment jsdom
// Раскладка «карточки групп»: сетка карточек, тап раскрывает группу на месте сетки, «назад» возвращает сетку.
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { GuideReferenceList } from './GuideReferenceList';
import type { ReferenceGroup, ReferenceItem } from './guideReferenceModel';
import { useGroupDrill } from './useGroupDrill';

const groups: ReferenceGroup[] = [
  {
    key: 'child', title: 'Детские режимы', hint: 'уязвимые и сердитые части', look: { hue: PAPER_HUE.peach, sign: 'child_care' },
    items: [
      { kind: 'mode', id: 'vulnerable_child', name: 'Уязвимый Ребёнок', sub: 'одиночество', hue: PAPER_HUE.peach },
      { kind: 'mode', id: 'angry_child', name: 'Сердитый Ребёнок', hue: PAPER_HUE.peach },
    ],
  },
  { key: 'healthy', title: 'Здоровые режимы', hint: 'ресурсные состояния', look: { hue: PAPER_HUE.sky, sign: 'together' }, items: [{ kind: 'mode', id: 'healthy_adult', name: 'Здоровый Взрослый' }] },
];

function Host({ onOpen }: { onOpen: (i: ReferenceItem) => void }) {
  const drill = useGroupDrill();
  return <GuideReferenceList groups={groups} layout="cards" onOpen={onOpen} drill={drill} back="Режимы" />;
}
const setup = (onOpen = vi.fn()) => ({ onOpen, ...render(<MemoryRouter><Host onOpen={onOpen} /></MemoryRouter>) });

describe('сетка карточек групп', () => {
  it('карточка на группу: название, подпись и число записей; самих записей не видно', () => {
    const { container } = setup();
    const cards = [...container.querySelectorAll('button.gr-card')];
    expect(cards.map((c) => c.querySelector('.ds-list-title')?.textContent)).toEqual(['Детские режимы', 'Здоровые режимы']);
    expect(cards[0].querySelector('.ds-list-sub')?.textContent).toBe('уязвимые и сердитые части');
    expect(cards.map((c) => c.querySelector('.gr-count')?.textContent)).toEqual(['2', '1']);
    expect(cards[0].querySelector('.gr-mark svg, .gr-mark *')).not.toBeNull(); // знак группы
    expect(container.textContent).not.toContain('Уязвимый Ребёнок');
  });

  it('тап по карточке раскрывает группу: шапка и записи; «назад» с подписью вкладки возвращает сетку', () => {
    const { container } = setup();
    fireEvent.click(container.querySelector('button.gr-card')!);
    expect(container.querySelector('.gr-card')).toBeNull();
    expect(container.querySelector('.gr-group-name')?.textContent).toBe('Детские режимы');
    expect(container.querySelector('.gr-group-hint')?.textContent).toBe('уязвимые и сердитые части');
    expect([...container.querySelectorAll('.gr-rows > button.gr-row--paper')].map((r) => r.querySelector('.ds-list-title')?.textContent))
      .toEqual(['Уязвимый Ребёнок', 'Сердитый Ребёнок']);
    const back = container.querySelector('.ds-back.gr-back')!;
    expect(back.textContent).toBe('Режимы');
    fireEvent.click(back);
    expect(container.querySelectorAll('button.gr-card')).toHaveLength(2);
    expect(container.querySelector('.gr-group')).toBeNull();
  });

  it('тап по записи открывает её лист', () => {
    const { container, onOpen } = setup();
    fireEvent.click(container.querySelectorAll('button.gr-card')[1]);
    fireEvent.click(container.querySelector('.gr-rows > button.gr-row')!);
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ kind: 'mode', id: 'healthy_adult' }));
  });
});
