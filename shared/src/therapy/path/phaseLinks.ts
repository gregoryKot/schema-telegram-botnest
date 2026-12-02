// Подсказка фазы пути по связям записи справочника: в каких этапах «Пути терапии» названы полями
// (`modeIds`, `techniques`, `noteIds`) сама запись или режимы и техники из её полей связей.
import { schemaGuide } from '../../schemaTherapy/guide';
import { buildConcernGuides } from '../../schemaTherapy/guide/concerns/all';
import { PHASE_BUILDERS } from '../../schemaTherapy/guide/phases/all';
import type { Tr } from '../../needs/types';

interface Refs {
  mode: readonly string[];
  technique: readonly string[];
  note: readonly string[];
}
const NONE: Refs = { mode: [], technique: [], note: [] };

/** Режимы и техники из полей связей схемы или запроса. */
function linksOf(kind: string, id: string, tr: Tr): Refs {
  if (kind === 'schema') {
    const s = schemaGuide(tr, id)?.guide;
    return s ? { ...NONE, mode: s.modeIds, technique: s.techniques } : NONE;
  }
  if (kind === 'concern') {
    const c = buildConcernGuides(tr).find((x) => x.id === id);
    return c
      ? { ...NONE, mode: c.modeIds ?? [], technique: c.techniques ?? [] }
      : NONE;
  }
  return NONE;
}

const OWN_WEIGHT = 2;

/**
 * Вес этапов справочника для адреса: сама запись в поле этапа — 2 за упоминание, её связь — 1.
 * Этапы без совпадений в карту не входят; адрес без вида или с видом без связей — пустая карта.
 */
export function guidePhaseWeights(
  address: string,
  tr: Tr,
): Map<string, number> {
  const m = /^([a-z]+):([^/]+)/.exec(address);
  const out = new Map<string, number>();
  if (!m) return out;
  const [, kind, id] = m;
  const own: Refs = kind in NONE ? { ...NONE, [kind]: [id] } : NONE;
  const linked = linksOf(kind, id, tr);
  const hits = (
    field: readonly string[] | undefined,
    refs: readonly string[],
  ) => (field ?? []).filter((x) => refs.includes(x)).length;
  for (const p of PHASE_BUILDERS.map((build) => build(tr))) {
    const count = (r: Refs) =>
      hits(p.modeIds, r.mode) +
      hits(p.techniques, r.technique) +
      hits(p.noteIds, r.note);
    const weight = OWN_WEIGHT * count(own) + count(linked);
    if (weight > 0) out.set(p.id, weight);
  }
  return out;
}
