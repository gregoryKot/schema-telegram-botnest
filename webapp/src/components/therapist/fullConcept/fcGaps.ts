// Связность: чего не хватает, чтобы части случая сошлись. Пробел неначатой главы не пробел.
import { FC_NEEDS, FC_SPHERES } from '../../../../../shared/src/therapy/fullConcept/ids';
import type { FcChapterKey } from '../../../../../shared/src/therapy/fullConcept/types';
import { modeName, schemaName } from './fcCaseBase';
import { chapterProgress } from './fcModel';
import { LOW_SPHERE, SPHERE_NAMES } from './questionsLife';
import { NEED_NAMES } from './questionsRoots';
import type { Doc, FcQuestion } from './fcTypes';

export interface FcGap { chapter: FcChapterKey; text: string; to: string }

/** Оценка потребности, ниже которой ждём выросшую из неё схему. */
const LOW_NEED = 2;
const quoted = (names: string[]) => names.map((n) => `«${n}»`).join(', ');

export function fcGaps(d: Doc, questions: FcQuestion[]): FcGap[] {
  const needs = FC_NEEDS.flatMap((id): FcGap[] => {
    const n = d.roots?.needs?.[id];
    if (n?.score === undefined || n.score < 0 || n.score > LOW_NEED || n.schemaIds?.length) return [];
    return [{ chapter: 'roots', to: `need-${id}`, text: `«${NEED_NAMES[id]}»: хватало мало, а схема не названа` }];
  });

  const aimed = new Set((d.goals?.items ?? []).flatMap((g) => g.schemaIds ?? []));
  const loose = (d.schemas?.main ?? []).filter((m) => !aimed.has(m.schemaId)).map((m) => schemaName(m.schemaId));
  const goals: FcGap[] = loose.length ? [{ chapter: 'goals', to: 'goals', text: `${quoted(loose)}: пока без цели` }] : [];

  const child = d.modes?.child ?? [];
  const covered = new Set([
    ...child.flatMap((c) => c.copingModeId ?? []),
    ...(d.cycles?.items ?? []).flatMap((c) => (c.childModeIds?.length ? c.copingModeIds ?? [] : [])),
  ]);
  // Эпизод Ребёнка держит один копинг: когда все заняты, разбор копинга — «От чего защищает».
  const open = child.find((c) => c.modeId && !c.copingModeId)?.modeId;
  const full = child.some((c) => c.modeId);
  const copings = (d.modes?.copings ?? []).filter((c) => !covered.has(c.modeId) && !c.protects?.trim()).map((c): FcGap => ({
    chapter: 'modes', to: open ? `child-${open}` : full ? `coping-${c.modeId}` : 'children',
    text: `${modeName(c.modeId)}: не видно, какого Ребёнка защищает`,
  }));

  // Трудность не привязана к сфере: сверяем по названию и молчим, когда их уже не меньше низких сфер.
  const low = FC_SPHERES.filter((id) => {
    const score = d.life?.spheres?.[id]?.score;
    return !!score && score <= LOW_SPHERE;
  });
  const problems = (d.life?.problems ?? []).flatMap((p) => p.text?.trim().toLowerCase() || []);
  const unnamed = low.map((id) => SPHERE_NAMES[id]).filter((name) => !problems.some((p) => p.includes(name.toLowerCase())));
  const spheres: FcGap[] = problems.length < low.length && unnamed.length
    ? [{ chapter: 'life', to: 'problems', text: problems.length
      // Какая трудность к какой сфере, неизвестно: поимённо — только когда не записано ни одной.
      ? `Низких сфер: ${low.length}, а трудностей записано: ${problems.length}`
      : `Оценка низкая, а трудности нет: ${quoted(unnamed)}` }] : [];

  const cycles = (d.cycles?.items ?? []).flatMap((c, i): FcGap[] => {
    const written = Object.entries(c).some(([k, v]) => k !== 'id' && (Array.isArray(v) ? v.length : String(v ?? '').trim()));
    return written && !c.schemaId ? [{ chapter: 'cycles', to: `cycle-${c.id}`, text: `Случай ${i + 1}: не отмечено, что укрепилось` }] : [];
  });

  return [...needs, ...spheres, ...copings, ...cycles, ...goals]
    .filter((g) => chapterProgress(questions, g.chapter, d).done > 0);
}
