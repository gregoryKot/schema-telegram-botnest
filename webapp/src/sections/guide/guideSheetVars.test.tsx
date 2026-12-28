// @vitest-environment jsdom
// Каждый нарисованный лист «Справочника» получает числа набора, а силуэт загрузки — тех же цветов.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as guide from '../../../../shared/src/schemaTherapy/guide';
import { PAPER_HUE, type PaperHue } from '../../../../shared/src/theme/paperHue';
import { sheetVars } from '../../../../shared/src/theme/paperSheet';
import { modeGroupLook } from '../../../../shared/src/theme/entityLook';
import { GuidePage } from '../../components/therapist/guide/GuideSheet';
import { REFERENCE_TABS, buildReference } from './guideReferenceModel';
import { GuideReferenceList } from './GuideReferenceList';
import { GuideReferenceSkeleton } from './GuideReferenceSkeleton';
import { GuidePrepTiles, PREP_TILES } from './GuidePrepTiles';
import { GuideSchemaTable } from './GuideSchemaTable';

const tr = (ty: string) => ty;
const ref = buildReference(guide, tr);
const noop = () => {};
const hueOf = (el: HTMLElement) => Number(el.style.getPropertyValue('--h')) as PaperHue;

/** Листы без чисел своего оттенка: лист только с --h взял бы чужую светлоту или запас. */
const bare = (els: Iterable<HTMLElement>) => [...els].filter((el) => {
  const set = sheetVars(hueOf(el));
  return el.style.getPropertyValue('--sheet-l') !== String(set['--sheet-l']) || el.style.getPropertyValue('--sheet-c') !== String(set['--sheet-c']);
});
const sheets = (root: ParentNode, selector = '.pp-paper') => [...root.querySelectorAll<HTMLElement>(selector)];

describe('листы «Справочника»', () => {
  it.each(REFERENCE_TABS.map((t) => t.id))('вкладка %s: карточки и листы с числами набора', (tab) => {
    for (const layout of ['cards', 'tiles'] as const) {
      const { container, unmount } = render(<GuideReferenceList groups={ref[tab]} layout={layout} openKey={null} onToggle={noop} onOpen={noop} />);
      expect(sheets(container).length, layout).toBeGreaterThan(0);
      expect(bare(sheets(container)), layout).toEqual([]);
      unmount();
    }
  }, 30_000);

  it('таблица схем, карточки «Перед сессией» и страница листа — с числами набора', () => {
    const { container } = render(
      <MemoryRouter>
        <GuideSchemaTable groups={ref.schemas} guides={guide.buildSchemaDomainGuides(tr)} onOpen={noop} />
        <GuidePrepTiles data={ref} onOpen={noop} />
        <GuidePage label="Техника" title="Лист" lede="Суть." sources="" look={{ hue: PAPER_HUE.sky, sign: 'talk' }} onClose={noop} />
      </MemoryRouter>,
    );
    const all = [...sheets(container, '.pp-paper.sg-group, .pp-paper.gr-row--paper'), ...sheets(document.body, '.gd-page')];
    expect(all.length).toBe(guide.buildSchemaDomainGuides(tr).length + PREP_TILES.length + 1);
    expect(bare(all)).toEqual([]);
  });

  it('копинги: подписи таблицы и знаки — оттенком своей группы режимов, своих цветов копинга нет', () => {
    const { container } = render(<GuideSchemaTable groups={ref.schemas} guides={guide.buildSchemaDomainGuides(tr)} onOpen={noop} />);
    const tags = sheets(container, '.gst-tag.pp-paper');
    const expected = (['coping_surrender', 'coping_avoidance', 'coping_overcompensation'] as const).map((id) => modeGroupLook(id).hue);
    expect(sheets(container, 'thead .gst-tag').slice(0, 3).map(hueOf)).toEqual(expected);
    expect(bare(tags)).toEqual([]);
    expect([...new Set(tags.map(hueOf))].sort()).toEqual([...expected].sort());
  });

  it('«Перед сессией»: карточка того же оттенка, что лист, который она открывает', () => {
    const { container } = render(<GuidePrepTiles data={ref} onOpen={noop} />);
    const sheetHue = PREP_TILES.map((t) => {
      const group = Object.values(ref).flat().find((g) => g.items.some((i) => i.kind === t.kind && i.id === t.id))!;
      return group.items.find((i) => i.kind === t.kind && i.id === t.id)!.hue ?? group.look.hue;
    });
    expect(sheets(container, '.gr-row--paper').map(hueOf)).toEqual(sheetHue);
  });

  it('силуэт: карточки — цвета групп режимов по порядку', () => {
    const cards = render(<GuideReferenceSkeleton />);
    expect(sheets(cards.container).map(hueOf)).toEqual(ref.modes.slice(0, 6).map((g) => g.look.hue));
    expect(bare(sheets(cards.container))).toEqual([]);
    expect(sheets(cards.container)[0].style.background).toBe('var(--sheet)');
  });
});
