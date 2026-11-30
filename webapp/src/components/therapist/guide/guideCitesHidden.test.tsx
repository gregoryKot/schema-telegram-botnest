// @vitest-environment jsdom
// Метки книг («[Кембридж, гл. 8]») в тексте листа по умолчанию не видны: ни тихой строкой, ни сырыми скобками;
// книги остаются в «Источниках».
import { describe, it, expect } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import * as guide from '../../../../../shared/src/schemaTherapy/guide';
import { resolveModeGuide, resolveSchemaGuide } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { phaseView } from '../../../sections/guide/guideReferencePhases';
import { buildNeedGuides } from '../../../sections/guide/guideReferenceNeeds';
import { ConcernGuideSheet } from './ConcernGuideSheet';
import { ModeGuideSheet } from './ModeGuideSheet';
import { NeedGuideSheet } from './NeedGuideSheet';
import { PhaseGuideSheet } from './PhaseGuideSheet';
import { PracticeNoteSheet } from './PracticeNoteSheet';
import { SchemaGuideSheet } from './SchemaGuideSheet';
import { TechniqueSheet } from './TechniqueSheet';

const tr = (_ty: string, vy: string) => vy;
const noop = () => {};
const sheet = { onOpenTechnique: noop, onClose: noop };
const LABEL = /\[[А-ЯЁA-Z][^\]]{0,60}\]/;

/** Листы, где метка видна: текст листа без блока «Источники». */
function leaks(nodes: { key: string; node: ReactNode }[]): string[] {
  return nodes.flatMap(({ key, node }) => {
    const { container } = render(<MemoryRouter>{node}</MemoryRouter>);
    const page = container.ownerDocument.body.cloneNode(true) as HTMLElement;
    page.querySelectorAll('.gd-sources').forEach((s) => s.remove());
    const found = page.querySelector('.gd-cite') ? 'gd-cite' : LABEL.exec(page.textContent ?? '')?.[0];
    cleanup();
    return found ? [`${key}: ${found}`] : [];
  });
}

describe('метки книг в тексте листа скрыты по умолчанию', () => {
  it.each([
    ['schema', () => guide.buildSchemaGuides(tr).map((g) => ({ key: g.schemaId, node: <SchemaGuideSheet schemaName="x" view={resolveSchemaGuide(guide, tr, g.schemaId)!} {...sheet} /> }))],
    ['mode', () => guide.buildModeGuides(tr).map((g) => ({ key: g.modeId, node: <ModeGuideSheet modeName="x" view={resolveModeGuide(guide, tr, g.modeId)!} {...sheet} /> }))],
    ['technique', () => guide.buildTechniqueGuides(tr).map((t) => ({ key: t.id, node: <TechniqueSheet technique={t} onClose={noop} /> }))],
    ['note', () => guide.practiceNotes(tr).map((n) => ({ key: n.id, node: <PracticeNoteSheet note={n} onClose={noop} /> }))],
    ['concern', () => guide.buildConcernGuides(tr).map((c) => ({ key: c.id, node: <ConcernGuideSheet concern={c} onClose={noop} /> }))],
    ['phase', () => guide.buildPhaseGuides(tr).map((p, _i, all) => ({ key: p.id, node: <PhaseGuideSheet view={phaseView(guide, tr, all, p.id)!} onOpenMode={noop} onOpenTechnique={noop} onOpenNote={noop} onOpenPhase={noop} onClose={noop} /> }))],
    ['need', () => buildNeedGuides(guide, tr).map((n) => ({ key: n.id, node: <NeedGuideSheet need={n} onOpenSchema={noop} onClose={noop} /> }))],
  ] as const)('%s', (_kind, build) => {
    expect(leaks(build()).slice(0, 5)).toEqual([]);
  });
});
