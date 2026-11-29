// @vitest-environment jsdom
// Сверка листов с единой таблицей порядка и названий (addressSlots.ts): на каждом из семи видов листа разделы идут
// по смыслам таблицы — у листов с вкладками внутри каждой вкладки, у лент по всему листу — и называются её именами.
import { describe, it, expect } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import * as guide from '../../../../../shared/src/schemaTherapy/guide';
import type { GuideArticleKind } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';
import {
  BETWEEN_TITLE,
  DO_TITLE,
  EVIDENCE_TITLE,
  EXTRA_SLOT,
  RELATED_GROUP_TITLE,
  RELATED_KINDS,
  RELATED_TITLE,
  RELATED_VISIBLE,
  SAY_TITLE,
  SECTION_SLOT,
  STUCK_TITLE,
  slotRank,
} from '../../../../../shared/src/schemaTherapy/guide/address/addressSlots';
import { SECTION_TITLES } from '../../../../../shared/src/schemaTherapy/guide/address/addressTitles';
import {
  resolveModeGuide,
  resolveSchemaGuide,
} from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { phaseView } from '../../../sections/guide/guideReferencePhases';
import { buildNeedGuides } from '../../../sections/guide/guideReferenceNeeds';
import { GUIDE_TAB_LABEL } from './guideTabsModel';
import { ConcernGuideSheet } from './ConcernGuideSheet';
import { ModeGuideSheet } from './ModeGuideSheet';
import { NeedGuideSheet } from './NeedGuideSheet';
import { PhaseGuideSheet } from './PhaseGuideSheet';
import { PracticeNoteSheet } from './PracticeNoteSheet';
import { SchemaGuideSheet } from './SchemaGuideSheet';
import { TechniqueSheet } from './TechniqueSheet';

const tr = (_ty: string, vy: string) => vy;
const noop = () => {};
const open = { onOpenMode: noop, onOpenSchema: noop, onOpenConcern: noop };
const sheet = { ...open, onOpenTechnique: noop, onClose: noop };

function slotOf(kind: GuideArticleKind, title: string) {
  const path = Object.keys(SECTION_TITLES[kind]).find(
    (p) => SECTION_TITLES[kind][p] === title && p in SECTION_SLOT[kind],
  );
  return (path && SECTION_SLOT[kind][path]) || EXTRA_SLOT[title];
}

const label = (s: Element) => s.getAttribute('aria-label')!;
const RELATED_ORDER = RELATED_KINDS.map((k) => RELATED_GROUP_TITLE[k]);

/** Нарушения блока «Связано» на листе: больше одного блока, чужая или не по порядку группа, больше пяти строк до раскрытия. */
function relatedFaults(container: HTMLElement): string[] {
  const blocks = [...container.querySelectorAll(`section[aria-label="${RELATED_TITLE}"]`)];
  const faults = blocks.length > 1 ? [`блоков «${RELATED_TITLE}»: ${blocks.length}`] : [];
  for (const block of blocks) {
    const groups = [...block.querySelectorAll('section[aria-label]')];
    const ranks = groups.map((g) => RELATED_ORDER.indexOf(label(g)));
    if (ranks.some((r, i) => r < 0 || (i > 0 && r <= ranks[i - 1])))
      faults.push(`группы: ${groups.map(label).join(' → ')}`);
    for (const g of groups) {
      const rows = g.querySelectorAll('.gd-row').length;
      if (rows > RELATED_VISIBLE) faults.push(`${label(g)}: ${rows} строк`);
    }
  }
  return faults;
}

const related: string[] = [];

/** Заголовки разделов каждой панели вкладки (у ленты — одна «панель» на весь лист), в порядке DOM. */
function titlesByPanel(node: ReactNode): string[][] {
  const { container } = render(<MemoryRouter>{node}</MemoryRouter>);
  related.push(...relatedFaults(container));
  const panels = [...container.querySelectorAll('[data-tab]')];
  const scopes = panels.length > 0 ? panels : [container];
  const out = scopes.map((p) =>
    [...p.querySelectorAll('section[aria-label]')].map((s) =>
      s.getAttribute('aria-label')!,
    ),
  );
  cleanup();
  return out;
}

describe('таблица порядка', () => {
  it.each(Object.keys(SECTION_TITLES) as GuideArticleKind[])(
    '%s: у каждого поля статьи есть смысл, лишних записей нет',
    (kind) => {
      expect(Object.keys(SECTION_SLOT[kind]).sort()).toEqual(
        Object.keys(SECTION_TITLES[kind]).sort(),
      );
    },
  );
});

describe('одно имя на один смысл', () => {
  it('имена полей и подпись вкладки берутся из таблицы', () => {
    const T = SECTION_TITLES;
    expect([
      T.mode.voice,
      T.schema.voice,
      T.technique.voice,
      T.note.voice,
      T.concern.voice,
      T.phase.voice,
    ]).toEqual(Array(6).fill(SAY_TITLE));
    expect([T.schema.interventions, T.note.points, T.phase.tasks]).toEqual(
      Array(3).fill(DO_TITLE),
    );
    expect([T.technique.evidence, T.concern.evidence]).toEqual(
      Array(2).fill(EVIDENCE_TITLE),
    );
    expect([
      T.mode.stuck,
      T.schema.stuck,
      T.concern.stuck,
      T.phase.stuck,
    ]).toEqual(Array(4).fill(STUCK_TITLE));
    expect([
      T.mode.betweenSessions,
      T.schema.betweenSessions,
      GUIDE_TAB_LABEL.between,
    ]).toEqual(Array(3).fill(BETWEEN_TITLE));
  });
});

describe('разделы листа идут в порядке таблицы под её именами', () => {
  it.each([
    [
      'schema',
      () =>
        guide
          .buildSchemaGuides(tr)
          .map((g) => (
            <SchemaGuideSheet
              key={g.schemaId}
              schemaName="x"
              view={resolveSchemaGuide(guide, tr, g.schemaId)!}
              {...sheet}
            />
          )),
    ],
    [
      'mode',
      () =>
        guide
          .buildModeGuides(tr)
          .map((g) => (
            <ModeGuideSheet
              key={g.modeId}
              modeName="x"
              view={resolveModeGuide(guide, tr, g.modeId)!}
              {...sheet}
            />
          )),
    ],
    [
      'technique',
      () =>
        guide
          .buildTechniqueGuides(tr)
          .map((t) => (
            <TechniqueSheet
              key={t.id}
              technique={t}
              usages={guide.techniqueUsageGroups(tr, t.id)}
              {...open}
              onClose={noop}
            />
          )),
    ],
    [
      'note',
      () =>
        guide
          .practiceNotes(tr)
          .map((n) => <PracticeNoteSheet key={n.id} note={n} onClose={noop} />),
    ],
    [
      'concern',
      () =>
        guide
          .buildConcernGuides(tr)
          .map((c) => (
            <ConcernGuideSheet key={c.id} concern={c} {...open} onClose={noop} />
          )),
    ],
    [
      'phase',
      () =>
        guide
          .buildPhaseGuides(tr)
          .map((p, _i, all) => (
            <PhaseGuideSheet
              key={p.id}
              view={phaseView(guide, tr, all, p.id)!}
              onOpenMode={noop}
              onOpenTechnique={noop}
              onOpenNote={noop}
              onOpenPhase={noop}
              onClose={noop}
            />
          )),
    ],
    [
      'need',
      () =>
        buildNeedGuides(guide, tr).map((n) => (
          <NeedGuideSheet
            key={n.id}
            need={n}
            onOpenSchema={noop}
            onClose={noop}
          />
        )),
    ],
  ] as const)('%s', (kind, build) => {
    const unknown = new Set<string>();
    const disorder: string[] = [];
    related.length = 0;
    for (const node of build()) {
      for (const titles of titlesByPanel(node)) {
        const ranks = titles.map((t) => {
          const slot = slotOf(kind, t);
          if (!slot) unknown.add(t);
          return slot ? slotRank(kind, slot) : -1;
        });
        if (
          ranks.some(
            (r, i) => i > 0 && r >= 0 && r < Math.max(...ranks.slice(0, i)),
          )
        )
          disorder.push(`${node.key}: ${titles.join(' → ')}`);
      }
    }
    expect([...unknown]).toEqual([]);
    expect(disorder.slice(0, 3)).toEqual([]);
    expect(related.slice(0, 3)).toEqual([]);
  });
});
