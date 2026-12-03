// @vitest-environment jsdom
// «В план» у запроса, потребности, этапа пути и «Для терапевта» (#1853, A2): кнопка есть, тап даёт заготовку с рубрикой из
// реестра и адресом источника, который находит свой текст; группа «Для терапевта» про самого терапевта — без кнопки.
// Сверка на настоящих текстах в обе стороны: кнопка — поле реестра с рубрикой, и у каждого такого поля есть кнопка.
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
import { ModeGuideSheet } from './ModeGuideSheet';
import { SchemaGuideSheet } from './SchemaGuideSheet';
import { TechniqueSheet } from './TechniqueSheet';
import { resolveModeGuide, resolveSchemaGuide } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import type { GuideArticleKind } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';
import { planDraft, techniqueDraft, type PlanSeed } from './guidePlan';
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

function expectByRegistry(kind: GuideArticleKind, taken: ReturnType<typeof pressAll>['taken'], group?: guide.PracticeGroupId) {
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

/** У каждого поля реестра с рубрикой нашлась кнопка хотя бы на одном листе вида. */
const expectAllFields = (kind: GuideArticleKind, taken: Array<{ field: string }>) =>
  expect(new Set(taken.map((d) => d.field))).toEqual(new Set(planFields(kind)));

describe('«В план» у видов справочника на настоящих текстах', () => {
  it('запрос: у полей реестра есть кнопки, рубрики — из реестра; без onPlan кнопок нет', () => {
    const techniquesOf = (ids: readonly guide.TechniqueId[] = []) => ids.flatMap((id) => guide.techniqueGuide(tr, id) ?? []);
    const all = guide.buildConcernGuides(tr).flatMap((c) => pressAll((onPlan) => (
      <ConcernGuideSheet concern={c} techniques={techniquesOf(c.techniques)} onOpenTechnique={noop} onPlan={onPlan} onClose={noop} />
    )).taken);
    expectByRegistry('concern', all);
    expectAllFields('concern', all);
    expect(new Set(all.map((d) => d.rubric))).toContain('relationship');
    expect(pressAll(() => <ConcernGuideSheet concern={guide.buildConcernGuides(tr)[0]} onClose={noop} />).taken).toEqual([]);
   }, 30_000);

  it('потребность: «Что делать» с выбором рубрики', () => {
    const all = buildNeedGuides(guide, tr).flatMap((n) => pressAll((onPlan) => <NeedGuideSheet need={n} onOpenSchema={noop} onPlan={onPlan} onClose={noop} />).taken);
    expect(all.length).toBeGreaterThan(0);
    expectByRegistry('need', all);
    expectAllFields('need', all);
    expect(all.every((d) => d.field === 'care' && d.pickRubric)).toBe(true);
  });

  it('этап пути: «На сессии» по задачам и техникам, адрес — этап (по нему подсказка фазы пути)', () => {
    const phases = guide.buildPhaseGuides(tr);
    const all = phases.flatMap((p) => pressAll((onPlan) => (
      <PhaseGuideSheet view={phaseView(guide, tr, phases, p.id)!} onOpenMode={noop} onOpenTechnique={noop} onOpenNote={noop} onOpenPhase={noop} onPlan={onPlan} onClose={noop} />
    )).taken);
    expect(all.length).toBeGreaterThan(0);
    expectByRegistry('phase', all);
    expectAllFields('phase', all);
    // Действия сквозных тем пути — в «Что делать», а не в «Главное»: у листа темы есть кнопка.
    for (const id of ['mode_order', 'session_frame', 'novice_checklist', 'progress_markers']) {
      expect(all.some((d) => d.sourceAddress === `phase:${id}/tasks`)).toBe(true);
    }
  });

  it('«Для терапевта»: пункты групп start, stuck, hard, method — с выбором рубрики; группа therapist — без кнопки', () => {
    const notes = guide.practiceNotes(tr);
    for (const group of ['start', 'stuck', 'hard', 'method'] as const) {
      const of = notes.filter((n) => n.group === group);
      expect(of.length).toBeGreaterThan(0);
      const all = of.flatMap((n) => pressAll((onPlan) => <PracticeNoteSheet note={n} onPlan={onPlan} onClose={noop} />).taken);
      expect(all.length).toBeGreaterThan(0);
      expectByRegistry('note', all, group);
      expectAllFields('note', all);
      expect(all.every((d) => d.pickRubric)).toBe(true);
    }
    const therapist = notes.filter((n) => n.group === 'therapist');
    expect(therapist.length).toBeGreaterThan(0);
    for (const n of therapist) expect(pressAll((onPlan) => <PracticeNoteSheet note={n} onPlan={onPlan} onClose={noop} />)).toMatchObject({ taken: [], without: true });
  });

  // Обход всех листов вида под покрытием CI идёт дольше 10 с.
  it('режим: у каждого поля реестра с рубрикой есть кнопка', () => {
    const modes = guide.buildModeGuides(tr).flatMap((g) => pressAll((onPlan) => (
      <ModeGuideSheet modeName="x" view={resolveModeGuide(guide, tr, g.modeId)!} onOpenTechnique={noop} onPlan={(seed) => onPlan(seed, { kind: 'mode', id: g.modeId })} onClose={noop} />
    )).taken);
    expectByRegistry('mode', modes);
    expectAllFields('mode', modes);
  }, 30_000);

  it('схема: у каждого поля реестра с рубрикой есть кнопка', () => {
    const schemas = guide.buildSchemaGuides(tr).flatMap((g) => pressAll((onPlan) => (
      <SchemaGuideSheet schemaName="x" view={resolveSchemaGuide(guide, tr, g.schemaId)!} onOpenTechnique={noop} onPlan={(seed) => onPlan(seed, { kind: 'schema', id: g.schemaId })} onClose={noop} />
    )).taken);
    expectByRegistry('schema', schemas);
    expectAllFields('schema', schemas);
  }, 30_000);

  it('техника: кнопка на каждом листе, заготовка — по реестру', () => {
    const all = guide.buildTechniqueGuides(tr).map((t) => {
      const taken: ReturnType<typeof techniqueDraft>[] = [];
      render(<MemoryRouter><TechniqueSheet technique={t} onPlan={() => taken.push(techniqueDraft(t))} onClose={noop} /></MemoryRouter>);
      for (const b of screen.getAllByRole('button', { name: /^В план/ })) fireEvent.click(b);
      cleanup();
      expect(taken.length).toBeGreaterThan(0);
      return taken;
    }).flat();
    expectByRegistry('technique', all);
    expectAllFields('technique', all);
  });

  it('тап по кнопке отдаёт заготовку с видом и id записи', () => {
    const onPlan = vi.fn();
    const need = buildNeedGuides(guide, tr)[0];
    render(<MemoryRouter><NeedGuideSheet need={need} onOpenSchema={noop} onPlan={onPlan} onClose={noop} /></MemoryRouter>);
    fireEvent.click(screen.getAllByRole('button', { name: /^В план/ })[0]);
    expect(onPlan).toHaveBeenCalledWith(expect.objectContaining({ field: 'care', pickRubric: true }), { kind: 'need', id: need.id });
  });
});
