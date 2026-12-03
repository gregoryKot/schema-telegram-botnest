// Модель вкладки «Концептуализация» в облике справочника: разделы, группы записей клиента, «Коротко» и пустое состояние.
import { NEED_ORDER, getNeedData } from '../../../../../shared/src/needs/needData';
import type { ConceptGraphModel, GraphModeCard, GraphSchemaCard } from '../../../../../shared/src/therapy/conceptGraph/conceptGraphTypes';
import type { TermGroup } from '../clientOverviewModel';

export type ConceptTabId = 'brief' | 'schemas' | 'modes' | 'goals' | 'notes';
export type RecordKind = 'schema' | 'mode';
/** Запись клиента, открытая листом. */
export interface RecordRef { kind: RecordKind; id: string }

/** Строка записи: `name` — в карточке группы (с alias в кавычках), `title`/`sub` — в «Коротко» и на листе. */
export interface RecordItem { kind: RecordKind; id: string; name: string; title: string; sub: string; note: string; group: string; alias: string; filled: boolean }
export interface RecordGroup { id: string; title: string; hint: string; items: RecordItem[] }

export function conceptTabList(counts: { schemas: number; modes: number; notes: boolean }) {
  return [
    { id: 'brief' as const, label: 'Коротко' },
    { id: 'schemas' as const, label: 'Схемы', count: counts.schemas },
    { id: 'modes' as const, label: 'Режимы', count: counts.modes },
    { id: 'goals' as const, label: 'Запрос и цели' },
    ...(counts.notes ? [{ id: 'notes' as const, label: 'Заметки' }] : []),
  ];
}

const schemaItem = (id: string, name: string, card: GraphSchemaCard | undefined, group: string): RecordItem => {
  const belief = card?.belief.trim() ?? '';
  return { kind: 'schema', id, name, title: name, sub: belief || group, note: belief, group, alias: '', filled: belief !== '' };
};

const modeItem = (id: string, name: string, card: GraphModeCard | undefined, group: string): RecordItem => {
  const alias = card?.alias.trim() ?? '';
  const manifest = card?.manifest.trim() ?? '';
  return {
    kind: 'mode', id, name: alias ? `${name} «${alias}»` : name, title: alias || name,
    sub: alias ? name : manifest || group, note: manifest, group, alias, filled: alias !== '' || manifest !== '',
  };
};

/** Группы записей (домены схем, группы режимов) в порядке справочника; строки — со словами клиента из графа. */
export function recordGroups(kind: RecordKind, groups: TermGroup[], graph: ConceptGraphModel): RecordGroup[] {
  const schemas = new Map(graph.schemas.map((c) => [c.id, c]));
  const modes = new Map(Object.values(graph.lanes).flat().map((c) => [c.modeId, c]));
  return groups.map((g) => ({
    id: g.id, title: g.name, hint: g.items.map((s) => s.name).join(' · '),
    items: g.items.map((s) => (kind === 'schema' ? schemaItem(s.id, s.name, schemas.get(s.id), g.name) : modeItem(s.id, s.name, modes.get(s.id), g.name))),
  }));
}

/** Три записи для «Коротко»: сначала со словами клиента, затем остальные; показ — в порядке групп. */
export function topRecords(groups: RecordGroup[], n = 3): RecordItem[] {
  const all = groups.flatMap((g) => g.items);
  const chosen = new Set([...all.filter((r) => r.filled), ...all.filter((r) => !r.filled)].slice(0, n));
  return all.filter((r) => chosen.has(r));
}

/** Пусто, если нет ни схем, ни режимов, ни текста запроса и целей: вместо «Коротко» — подсказка и одно действие. */
export function isConceptEmpty(d: { schemaIds: readonly string[]; modeIds: readonly string[]; currentProblems?: string | null; goals?: string | null }): boolean {
  return d.schemaIds.length === 0 && d.modeIds.length === 0 && !d.currentProblems?.trim() && !d.goals?.trim();
}

/** «Цикл» шагами: свободный текст режется по стрелкам «→» и «->»; без стрелок — один шаг. */
export function cycleSteps(text: string): string[] {
  return text.split(/\s*(?:→|->)\s*/).map((s) => s.trim()).filter(Boolean);
}

export interface NeedEntry { id: string; name: string }
/** Потребности: блокированы — схемами, есть опора — здоровые режимы заботятся; порядок NEED_ORDER. */
export function needColumns({ schemas, lanes }: ConceptGraphModel): { blocked: NeedEntry[]; met: NeedEntry[] } {
  const data = getNeedData('ty');
  const pick = (ids: Set<string>) => NEED_ORDER.filter((id) => ids.has(id)).map((id) => ({ id, name: data[id].name }));
  return {
    blocked: pick(new Set(schemas.flatMap((s) => s.needIds))),
    met: pick(new Set(lanes.healthy.flatMap((m) => m.needs.map((x) => x.id)))),
  };
}

/** Связанные записи листа: у схемы — режимы, которые её включают, у режима — его схемы. */
export function linkedRecords(ref: RecordRef, graph: ConceptGraphModel): string[] {
  const modes = Object.values(graph.lanes).flat();
  if (ref.kind === 'schema') return modes.filter((m) => m.schemas.some((s) => s.id === ref.id)).map((m) => m.modeId);
  return modes.find((m) => m.modeId === ref.id)?.schemas.map((s) => s.id) ?? [];
}
