// @vitest-environment jsdom
// «В план» у запроса, потребности, этапа пути и «Для терапевта» (#1853, A2): кнопка есть, тап даёт заготовку с рубрикой из
// реестра и адресом источника, который находит свой текст; группа «Для терапевта» про самого терапевта — без кнопки.
// Сверка на настоящих текстах: вид с советами в реестре не остаётся листом без кнопки.
import { describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import * as guide from '../../../../../shared/src/schemaTherapy/guide';
import { planFieldRule, planFields } from '../../../../../shared/src/therapy/plan/planRegistry';
import { buildNeedGuides } from '../../../sections/guide/guideReferenceNeeds';
import { phaseView } from '../../../sections/guide/guideReferencePhases';
import { ConcernGuideSheet } from './ConcernGuideSheet';
import { NeedGuideSheet } from './NeedGuideSheet';
import { PhaseGuideSheet } from './PhaseGuideSheet';
import { PracticeNoteSheet } from './PracticeNoteSheet';
import { planDraft, type PlanSeed } from './guidePlan';
import type { PlanFn } from './guidePlanAction';

const tr = (_ty: string, vy: string) => vy;
const noop = () => {};

/** Рисует лист с onPlan, жмёт все «В план», отдаёт заготовки с адресами. */
function pressAll(build: (onPlan: PlanFn) => ReactNode) {
  const taken: Array<PlanSeed & { sourceAddress: string }> = [];
  const onPlan: PlanFn = (seed, from) => taken.push(planDraft(seed, from));
  render(<MemoryRouter>{build(onPlan)}</MemoryRouter>);
  const pressVisible = () => {
    const more = screen.queryByRole('button', { name: 'Подробнее' });
    if (more) fireEvent.click(more);
    for (const b of screen.queryAllByRole('button', { name: /^В план/ })) fireEvent.click(b);
  };
  const tabs = screen.queryAllByRole('tab');
  pressVisible();
  for (const tab of tabs) { fireEvent.click(tab); pressVisible(); }
  const without = taken.length === 0 && screen.queryAllByRole('button', { name: /^В план/ }).length === 0;
  cleanup();
  return { taken, without };
}

function expectByRegistry(kind: 'concern' | 'need' | 'phase' | 'note', taken: ReturnType<typeof pressAll>['taken'], group?: guide.PracticeGroupId) {
  for (const d of taken) {
    const rule = planFieldRule(kind, d.field, group)!;
    expect('skip' in rule).toBe(false);
    if ('rubric' in rule) expect(d.rubric).toBe(rule.rubric);
    else expect(d.pickRubric).toBe(true);
    expect(d.sourceAddress.startsWith(`${kind}:`)).toBe(true);
    expect(guide.resolveAddress(d.sourceAddress, tr)).toBeTruthy();
    expect(planFields(kind)).toContain(d.field);
  }
}

describe('«В план» у видов справочника на настоящих текстах', () => {
  it('запрос: у полей реестра есть кнопки, рубрики — из реестра; без onPlan кнопок нет', () => {
    const all = guide.buildConcernGuides(tr).flatMap((c) => pressAll((onPlan) => <ConcernGuideSheet concern={c} onPlan={onPlan} onClose={noop} />).taken);
    expect(all.length).toBeGreaterThan(0);
    expectByRegistry('concern', all);
    expect(new Set(all.map((d) => d.rubric))).toContain('relationship');
    expect(pressAll(() => <ConcernGuideSheet concern={guide.buildConcernGuides(tr)[0]} onClose={noop} />).taken).toEqual([]);
  });

  it('потребность: «Что делать» с выбором рубрики', () => {
    const all = buildNeedGuides(guide, tr).flatMap((n) => pressAll((onPlan) => <NeedGuideSheet need={n} onOpenSchema={noop} onPlan={onPlan} onClose={noop} />).taken);
    expect(all.length).toBeGreaterThan(0);
    expectByRegistry('need', all);
    expect(all.every((d) => d.field === 'care' && d.pickRubric)).toBe(true);
  });

  it('этап пути: «На сессии» по задачам и техникам, адрес — этап (по нему подсказка фазы пути)', () => {
    const phases = guide.buildPhaseGuides(tr);
    const all = phases.flatMap((p) => pressAll((onPlan) => (
      <PhaseGuideSheet view={phaseView(guide, tr, phases, p.id)!} onOpenMode={noop} onOpenTechnique={noop} onOpenNote={noop} onOpenPhase={noop} onPlan={onPlan} onClose={noop} />
    )).taken);
    expect(all.length).toBeGreaterThan(0);
    expectByRegistry('phase', all);
    expect(new Set(all.map((d) => d.field))).toEqual(new Set(['tasks', 'techniques']));
  });

  it('«Для терапевта»: пункты групп start, stuck, hard, method — с выбором рубрики; группа therapist — без кнопки', () => {
    const notes = guide.practiceNotes(tr);
    for (const group of ['start', 'stuck', 'hard', 'method'] as const) {
      const of = notes.filter((n) => n.group === group);
      expect(of.length).toBeGreaterThan(0);
      const all = of.flatMap((n) => pressAll((onPlan) => <PracticeNoteSheet note={n} onPlan={onPlan} onClose={noop} />).taken);
      expect(all.length).toBeGreaterThan(0);
      expectByRegistry('note', all, group);
      expect(all.every((d) => d.pickRubric)).toBe(true);
    }
    const therapist = notes.filter((n) => n.group === 'therapist');
    expect(therapist.length).toBeGreaterThan(0);
    for (const n of therapist) expect(pressAll((onPlan) => <PracticeNoteSheet note={n} onPlan={onPlan} onClose={noop} />)).toMatchObject({ taken: [], without: true });
  });

  it('тап по кнопке отдаёт заготовку с видом и id записи', () => {
    const onPlan = vi.fn();
    const need = buildNeedGuides(guide, tr)[0];
    render(<MemoryRouter><NeedGuideSheet need={need} onOpenSchema={noop} onPlan={onPlan} onClose={noop} /></MemoryRouter>);
    fireEvent.click(screen.getAllByRole('button', { name: /^В план/ })[0]);
    expect(onPlan).toHaveBeenCalledWith(expect.objectContaining({ field: 'care', pickRubric: true }), { kind: 'need', id: need.id });
  });
});
