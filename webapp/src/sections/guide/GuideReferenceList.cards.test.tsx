// @vitest-environment jsdom
// Раскладка «карточки групп»: сетка карточек, тап раскрывает записи в самой карточке, открыта одна.
import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { GuideClientScope } from '../../components/therapist/guide/GuideClientScope';
import { GuideReferenceList } from './GuideReferenceList';
import type { ReferenceGroup, ReferenceItem } from './guideReferenceModel';

const mode = (id: string, name: string): ReferenceItem => ({ kind: 'mode', id, name, sub: 'суть', hue: PAPER_HUE.peach });
const rebel = mode('rebel', 'Бунтарь'), analyzer = mode('over_analyzer', 'Сверханализатор');
const groups: ReferenceGroup[] = [
  {
    key: 'child', title: 'Детские режимы', hint: 'уязвимые и сердитые части', look: { hue: PAPER_HUE.peach, sign: 'child_care' },
    items: [mode('vulnerable_child', 'Уязвимый Ребёнок'), mode('angry_child', 'Сердитый Ребёнок')],
  },
  { key: 'healthy', title: 'Здоровые режимы', hint: 'ресурсные состояния', look: { hue: PAPER_HUE.sky, sign: 'together' }, items: [mode('healthy_adult', 'Здоровый Взрослый')] },
  {
    key: 'proposed', title: 'Неофициальные режимы', about: ['Не входят в базовую модель', 'У Arntz иначе'], look: { hue: PAPER_HUE.lilac, sign: 'cluster' },
    items: [rebel, analyzer], sections: [{ title: 'Детские', hint: 'уязвимые части', items: [rebel] }, { title: 'Копинговые', items: [analyzer] }],
  },
];

/** Раскрытую группу держит экран (useGuideView) — здесь то же одной строкой. */
function Cards({ onOpen }: { onOpen: (item: ReferenceItem) => void }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  return <GuideReferenceList groups={groups} layout="cards" openKey={openKey} onToggle={(k) => setOpenKey(openKey === k ? null : k)} onOpen={onOpen} />;
}

const setup = (onOpen = vi.fn()) => {
  const view = render(
    <GuideClientScope client={{ id: 7 as never, name: 'Анна' }} modeIds={['angry_child']} schemaIds={[]} concernIds={[]}>
      <Cards onOpen={onOpen} />
    </GuideClientScope>,
  );
  const cards = () => [...view.container.querySelectorAll('button.gr-card')];
  const leafs = () => [...view.container.querySelectorAll('button.gr-leaf')].map((b) => b.textContent);
  return { onOpen, cards, leafs, ...view };
};

describe('сетка карточек групп', () => {
  it('карточка на группу: название, подпись, знак и число записей; свёрнута, записей не видно', () => {
    const { cards, leafs } = setup();
    expect(cards().map((c) => c.querySelector('.ds-list-title')?.textContent)).toEqual(['Детские режимы', 'Здоровые режимы', 'Неофициальные режимы']);
    expect(cards()[0].querySelector('.ds-list-sub')?.textContent).toBe('уязвимые и сердитые части');
    expect(cards().map((c) => c.querySelector('.gr-count')?.textContent)).toEqual(['2', '1', '2']);
    expect(cards()[0].querySelector('.gr-mark svg')).not.toBeNull();
    expect(cards().map((c) => c.getAttribute('aria-expanded'))).toEqual(['false', 'false', 'false']);
    expect(leafs()).toEqual([]);
  });

  it('тап раскрывает записи в карточке (метка «у клиента» — у его режима); открыта одна, повторный тап сворачивает', () => {
    const { cards, leafs } = setup();
    fireEvent.click(cards()[0]);
    expect(cards().map((c) => c.getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false']);
    expect(leafs()).toEqual(['Уязвимый Ребёнок', 'Сердитый Ребёнок' + 'у клиента']);
    fireEvent.click(cards()[1]);
    expect(cards().map((c) => c.getAttribute('aria-expanded'))).toEqual(['false', 'true', 'false']);
    expect(leafs()).toEqual(['Здоровый Взрослый']);
    fireEvent.click(cards()[1]);
    expect(leafs()).toEqual([]);
  });

  it('тап по записи открывает её лист', () => {
    const { container, cards, onOpen } = setup();
    fireEvent.click(cards()[1]);
    fireEvent.click(container.querySelector('button.gr-leaf')!);
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ kind: 'mode', id: 'healthy_adult' }));
  });

  it('группа с подгруппами: абзацы «откуда», подзаголовки с подписью раскрыты, тап сворачивает свою подгруппу', () => {
    const { container, cards, leafs } = setup();
    fireEvent.click(cards()[2]);
    expect([...container.querySelectorAll('.gr-fold-about')].map((p) => p.textContent)).toEqual(['Не входят в базовую модель', 'У Arntz иначе']);
    const heads = () => [...container.querySelectorAll('button.sg-fold-head')];
    expect(heads().map((h) => `${h.textContent}:${h.getAttribute('aria-expanded')}`)).toEqual(['Детскиеуязвимые части:true', 'Копинговые:true']);
    expect(leafs()).toEqual(['Бунтарь', 'Сверханализатор']);
    fireEvent.click(heads()[0]);
    expect(heads().map((h) => h.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
    expect(leafs()).toEqual(['Сверханализатор']);
    fireEvent.click(heads()[0]);
    expect(leafs()).toEqual(['Бунтарь', 'Сверханализатор']);
  });
});
