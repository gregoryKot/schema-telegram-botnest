// @vitest-environment jsdom
// Правило владельца (2026-11, frontend-visual.md): текст для чтения оформлен — абзац короткий, перечисление списком.
// Сверка на настоящих текстах: шапка таблицы «Схем» с раскрытой врезкой и подписи групп каждой вкладки «Справочника».
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import * as guide from '../../../../shared/src/schemaTherapy/guide';
import { REFERENCE_TABS, buildReference } from './guideReferenceModel';
import { GuideReferenceList } from './GuideReferenceList';
import { GuideSchemaTable } from './GuideSchemaTable';
import { MemoryRouter } from 'react-router-dom';
import { ConcernGuideSheet } from '../../components/therapist/guide/ConcernGuideSheet';
import { TechniqueSheet } from '../../components/therapist/guide/TechniqueSheet';
import { GuideSection } from '../../components/therapist/guide/GuideSection';
import { GuidePoints } from '../../components/therapist/guide/GuidePoints';
import { GuideCard } from '../../components/therapist/guide/GuideCard';
import { PARAGRAPH_MAX as LIMIT, splitParagraphs } from '../../components/therapist/guide/guideTextModel';

/** Потолок абзаца без меток книг: длиннее — делить на абзацы, список или пары «термин — суть». */
const PARAGRAPH_MAX = LIMIT;
const READING = 'p, li, .sg-hint, .gd-para';

/** Свой текст блока: без вложенных абзацев и пунктов, их считают отдельно. */
function ownText(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll(`${READING}, button`).forEach((n) => n.remove());
  return copy.textContent ?? '';
}

/** Абзацы и пункты длиннее потолка; метки книг «[Янг, гл. 1]» не считаются. Пустой список — текст в порядке. */
function wallProblems(root: ParentNode): string[] {
  // Библиография («Источники») — перечень ссылок, а не текст для чтения.
  return [...root.querySelectorAll(READING)].filter((el) => !el.closest('.gd-sources'))
    .map((el) => ownText(el).replace(/\s*\[[^[\]]+\]/g, '').trim())
    .filter((text) => text.length > PARAGRAPH_MAX)
    .map((text) => `${text.length} знаков: «${text.slice(0, 40)}…»`);
}

const tr = (ty: string) => ty;
const ref = buildReference(guide, tr);

describe('справочник: текст для чтения не полотном', () => {
  it('шапка таблицы «Схем»: лид, три копинга блоками, врезка — короткие абзацы и список уровней', () => {
    const { container } = render(<GuideSchemaTable groups={ref.schemas} guides={guide.buildSchemaDomainGuides(tr)} onOpen={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /Почему копинг держит схему/ }));
    const intro = container.querySelector('.gst-intro')!;
    expect(intro.querySelectorAll('.gst-style')).toHaveLength(3);
    expect(intro.querySelectorAll('.gst-levels li')).toHaveLength(4);
    expect(intro.querySelectorAll('.gd-cite')).toHaveLength(0); // метки книг скрыты, пока не включены в «Источниках»
    expect(intro.textContent).not.toMatch(/\[[А-Я][^\]]*\]/);
    expect(wallProblems(intro)).toEqual([]);
  });

  it('подсказка как читать таблицу: «Про клиента» — только когда отметка доступна', () => {
    const props = { groups: ref.schemas, guides: guide.buildSchemaDomainGuides(tr), onOpen: () => {} };
    const { container, rerender } = render(<GuideSchemaTable {...props} />);
    expect(container.querySelector('.gst-how')!.textContent).not.toContain('Про клиента');
    rerender(<GuideSchemaTable {...props} onMark={() => {}} />);
    expect(container.querySelector('.gst-how')!.textContent).toContain('Про клиента');
  });

  it.each(REFERENCE_TABS.map((t) => t.id))('подписи групп вкладки %s', (tab) => {
    const { container } = render(<GuideReferenceList groups={ref[tab]} layout="tiles" onOpen={() => {}} />);
    expect(wallProblems(container)).toEqual([]);
  });

  it.each(REFERENCE_TABS.map((t) => t.id))('подписи карточек и шапок групп (hint, about) вкладки %s не длиннее потолка', (tab) => {
    const long = ref[tab].flatMap((g) => [g.hint, g.about]).filter((t): t is string => !!t && t.length > PARAGRAPH_MAX);
    expect(long).toEqual([]);
  });

  const box = (html: string) => Object.assign(document.createElement('div'), { innerHTML: html });

  it('красный образец: абзац в 400 знаков', () => {
    expect(wallProblems(box(`<p>${'а'.repeat(400)}</p>`))).toEqual([expect.stringMatching(/^400 знаков/)]);
  });

  it('контрольный образец: тот же текст абзацем и списком, длинная метка книги не в счёт', () => {
    const split = box(`<p>${'а'.repeat(200)}</p><ul><li>${'а'.repeat(200)}</li></ul>`);
    expect(wallProblems(split)).toEqual([]);
    expect(wallProblems(box(`<p>${'а'.repeat(290)} [Арнтц ПРЛ, гл. 2; Rijkeboer &amp; Lobbestael, 2012; van Wijk-Herbrink et al., 2018]</p>`))).toEqual([]);
  });

  const STONE = `${'Первая фраза ровно такая, какой бывает длинное объяснение в справочнике. '.repeat(3)}`;
  const WALL = `${STONE}${STONE}${STONE}`.trim();

  it('общие блоки листа делят стену на абзацы: раздел, пункт списка, карточка', () => {
    const { container } = render(<div>
      <GuideSection title="Раздел" text={WALL} />
      <GuidePoints items={[WALL]} />
      <ul><GuideCard title="Карточка" text={WALL} /></ul>
    </div>);
    fireEvent.click(screen.getByRole('button', { name: /Карточка/ }));
    expect(container.querySelectorAll('.gd-para').length).toBeGreaterThanOrEqual(6);
    expect(wallProblems(container)).toEqual([]);
  });

  it('запрос «ПРЛ»: «Режимная модель» не стена', () => {
    const bpd = guide.buildConcernGuides(tr).find((c) => c.id === 'bpd')!;
    const { container } = render(<MemoryRouter><ConcernGuideSheet concern={bpd} onClose={() => {}} /></MemoryRouter>);
    expect(container.querySelector('[aria-label="Режимная модель"]')).not.toBeNull();
    expect(wallProblems(container)).toEqual([]);
  });

  it('«Когда не делать» у каждой техники — абзацами', () => {
    for (const t of guide.buildTechniqueGuides(tr).filter((x) => x.cautions)) {
      const { container, unmount } = render(<MemoryRouter><TechniqueSheet technique={t} onClose={() => {}} /></MemoryRouter>);
      expect(wallProblems(container), t.id).toEqual([]);
      unmount();
    }
  });

  // Все построители справочника; полный перечень видов записей. Формы «ты» и «вы» держат один потолок.
  const ENTRIES: Record<string, (tr: (ty: string, vy: string) => string) => unknown[]> = {
    mode: (t) => guide.buildModeGuides(t), proposedMode: (t) => guide.buildProposedModeGuides(t),
    technique: (t) => guide.buildTechniqueGuides(t), schemaDomain: (t) => guide.buildSchemaDomainGuides(t),
    schema: (t) => guide.buildSchemaGuides(t), proposedSchema: (t) => guide.buildProposedSchemaGuides(t),
    note: (t) => guide.practiceNotes(t), concern: (t) => guide.buildConcernGuides(t),
    phase: (t) => guide.buildPhaseGuides(t), need: () => guide.needGuides(),
  };
  const FORMS: Record<string, (ty: string, vy: string) => string> = { ты: (ty) => ty, вы: (_ty, vy) => vy };
  const textWalls = (v: unknown, path: string): string[] => {
    if (typeof v === 'string') {
      const text = v.replace(/\s*\[[^[\]]+\]/g, '').trim();
      return splitParagraphs(text).filter((p) => p.length > PARAGRAPH_MAX).map((p) => `${path}: ${p.slice(0, 40)}…`);
    }
    if (Array.isArray(v)) return v.flatMap((x, i) => textWalls(x, `${path}[${i}]`));
    if (v && typeof v === 'object') return Object.entries(v).filter(([k]) => k !== 'sources').flatMap(([k, x]) => textWalls(x, `${path}.${k}`));
    return [];
  };

  it.each(Object.keys(FORMS).flatMap((f) => Object.keys(ENTRIES).map((k) => [f, k])))(
    'форма «%s»: все текстовые поля записей вида %s делятся на абзацы до потолка', (form, kind) => {
      expect(ENTRIES[kind](FORMS[form]).flatMap((e, i) => textWalls(e, `${kind}#${i}`))).toEqual([]);
    });

  // Ширина строки: 65ch у каждого текстового класса листа справочника (CSS-правило, jsdom его не считает).
  const cssRule = (file: string, selector: string) => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../styles', file), 'utf8');
    return css.split('}').filter((r) => r.split('{')[0].split(',').some((x) => x.trim() === selector)).map((r) => r.split('{')[1]).join(';');
  };
  it.each([
    ['therapist-guide.css', '.gd-para'], ['therapist-guide.css', '.gd-text'],
    ['therapist-guide.css', '.gd-points > li'], ['guide-reference.css', '.gr-answer-text'],
  ])('%s: у %s строка не шире 65ch', (file, selector) => {
    expect(cssRule(file, selector)).toMatch(/max-width:\s*65ch/);
  });
  it('красный образец ширины: правило без max-width не проходит', () => {
    expect(cssRule('therapist-guide.css', '.gd-head')).not.toMatch(/max-width:\s*65ch/);
  });

  it('красный образец данных: фраза в 400 знаков без «;» и «:» неделима', () => {
    expect(textWalls('а'.repeat(400), 'x')).toHaveLength(1);
    expect(textWalls(`${'а'.repeat(200)}. ${'Б'.repeat(200)}`, 'x')).toEqual([]);
  });
});
