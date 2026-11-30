// @vitest-environment jsdom
// Сверка «реестр «В план» ↔ экран» (#1853, A2): у каждого поля реестра с рубрикой или выбором лист его вида рисует
// кнопку (data-plan-field); с листа запроса и «Для терапевта» уходит черновик с рубрикой реестра и адресом раздела.
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { buildConcernGuides, needGuides, practiceNotes } from '../../../../../shared/src/schemaTherapy/guide';
import { buildPhaseGuides } from '../../../../../shared/src/schemaTherapy/guide/phases/all';
import type { GuideArticleKind } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';
import { planFields } from '../../../../../shared/src/therapy/plan/planRegistry';
import { FIXTURE_TECHNIQUES, FIXTURE_VIEW, FIXTURE_SCHEMA_VIEW } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide.fixture';
import { ConcernGuideSheet } from './ConcernGuideSheet';
import { NeedGuideSheet } from './NeedGuideSheet';
import { PhaseGuideSheet } from './PhaseGuideSheet';
import { PracticeNoteSheet } from './PracticeNoteSheet';
import { ModeGuideSheet } from './ModeGuideSheet';
import { SchemaGuideSheet } from './SchemaGuideSheet';
import { TechniqueSheet } from './TechniqueSheet';
import { planDraft, type PlanFromSheet } from './guidePlan';

const tr = (ty: string) => ty;
const TEXT = 'Первый шаг работы. Второй шаг работы.';
// Каждое поле «в план» непустое: кнопка обязана появиться, если лист её проводит.
function filled<T extends object>(rec: T, kind: GuideArticleKind, lists: string[] = []): T {
  const out: Record<string, unknown> = { ...rec };
  for (const f of planFields(kind)) {
    if (f === 'techniques') continue; // техники приходят листу отдельным списком
    out[f] = Array.isArray(out[f]) || lists.includes(f) ? [TEXT] : TEXT;
  }
  return out as T;
}
const noop = () => {};
const shown = (ui: ReactNode) => {
  const { container, unmount } = render(<MemoryRouter>{ui}</MemoryRouter>);
  const fields = new Set([...container.querySelectorAll('[data-plan-field]')].map((b) => b.getAttribute('data-plan-field')));
  unmount();
  return fields;
};

const concern = buildConcernGuides(tr)[0];
const need = needGuides()[0];
const phase = buildPhaseGuides(tr)[0];
const note = practiceNotes(tr).find((n) => n.group !== 'therapist')!;
const sheets: Record<GuideArticleKind, (onPlan: PlanFromSheet) => ReactNode> = {
  concern: (onPlan) => <ConcernGuideSheet concern={filled(concern, 'concern')} techniques={FIXTURE_TECHNIQUES} onOpenTechnique={noop} onPlan={onPlan} onClose={noop} />,
  need: (onPlan) => (
    <NeedGuideSheet need={{ id: need.id, name: 'Привязанность', subtitle: '', guide: filled(need, 'need'), domain: { id: 'd', name: 'Домен', note: '' }, schemas: [] }} onOpenSchema={noop} onPlan={onPlan} onClose={noop} />
  ),
  phase: (onPlan) => (
    <PhaseGuideSheet view={{ phase: filled(phase, 'phase', ['tasks']), modes: [], techniques: FIXTURE_TECHNIQUES, notes: [] }} onOpenMode={noop} onOpenTechnique={noop} onOpenNote={noop} onOpenPhase={noop} onPlan={onPlan} onClose={noop} />
  ),
  note: (onPlan) => <PracticeNoteSheet note={filled(note, 'note')} onPlan={onPlan} onClose={noop} />,
  mode: (onPlan) => <ModeGuideSheet modeName="Режим" view={{ ...FIXTURE_VIEW, guide: filled(FIXTURE_VIEW.guide, 'mode') }} onOpenTechnique={noop} onPlan={(s) => onPlan(s, { kind: 'mode', id: 'm' })} onClose={noop} />,
  schema: (onPlan) => <SchemaGuideSheet schemaName="Схема" view={{ ...FIXTURE_SCHEMA_VIEW, guide: filled(FIXTURE_SCHEMA_VIEW.guide, 'schema') }} onOpenTechnique={noop} onPlan={(s) => onPlan(s, { kind: 'schema', id: 's' })} onClose={noop} />,
  technique: () => <TechniqueSheet technique={FIXTURE_TECHNIQUES[0]} onPlan={noop} onClose={noop} />,
};

describe('реестр «В план» ↔ экран', () => {
  for (const kind of Object.keys(sheets) as GuideArticleKind[]) {
    it(`лист вида ${kind}: кнопка у каждого поля «в план»`, () => {
      expect([...shown(sheets[kind](vi.fn()))].sort()).toEqual(planFields(kind).sort());
    });
  }

  it('«Для терапевта» группы therapist — без кнопки', () => {
    const own = practiceNotes(tr).find((n) => n.group === 'therapist')!;
    expect(shown(<PracticeNoteSheet note={own} onPlan={vi.fn()} onClose={noop} />).size).toBe(0);
  });
});

describe('черновик с листа', () => {
  const draftFrom = (ui: (onPlan: PlanFromSheet) => ReactNode, name: string) => {
    const onPlan = vi.fn<PlanFromSheet>();
    render(<MemoryRouter>{ui(onPlan)}</MemoryRouter>);
    fireEvent.click(screen.getAllByRole('button', { name, hidden: true })[0]);
    const [seed, from] = onPlan.mock.calls[0];
    return planDraft(seed, from);
  };

  it('запрос: «Кризис» — рубрика «Безопасность», адрес раздела', () => {
    const c = { ...concern, crisis: TEXT, inSession: '', course: '' };
    const d = draftFrom((onPlan) => <ConcernGuideSheet concern={c} onPlan={onPlan} onClose={noop} />, 'В план: Безопасность');
    expect(d).toMatchObject({ rubric: 'safety', sourceAddress: `concern:${concern.id}/crisis`, parts: ['Первый шаг работы.', 'Второй шаг работы.'] });
  });

  it('«Для терапевта»: пункт с рубрикой по тексту и выбором, адрес — «Что делать»', () => {
    const n = { ...note, points: [TEXT] };
    const d = draftFrom((onPlan) => <PracticeNoteSheet note={n} onPlan={onPlan} onClose={noop} />, 'В план: Первый шаг работы.');
    expect(d).toMatchObject({ pickRubric: true, sourceAddress: `note:${note.id}/points` });
  });
});
