// Модель «Бланка случая»: строки из текста, потребности без статуса, четыре листа режимов.
import { MODE_GROUPS } from '../../../schemaTherapyData';
import { NEED_ORDER } from '../../../../../shared/src/needs/needData';
import type { ConceptGraphModel } from '../../../../../shared/src/therapy/conceptGraph/conceptGraphTypes';
import { needColumns, type NeedEntry, type RecordGroup, type RecordItem } from './conceptTabModel';

/** Текст поля строками: по переводу строки, пустые и пробельные отброшены. */
export function textLines(text: string | null | undefined): string[] {
  return (text ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
}

/** Потребности, которые вывели схемы или здоровые режимы, в порядке NEED_ORDER, без «блокирована / есть опора». */
export function blankNeeds(graph: ConceptGraphModel): NeedEntry[] {
  const { blocked, met } = needColumns(graph);
  const ids = new Set([...blocked, ...met].map((n) => n.id));
  return NEED_ORDER.filter((id) => ids.has(id)).map((id) => [...blocked, ...met].find((n) => n.id === id)!);
}

export interface ModeSheet {
  id: 'critic' | 'child' | 'coping' | 'healthy';
  title: string;
  /** Группа данных, по которой берутся оттенок и знак листа. */
  lookId: string;
  /** Три копинга — один лист и во всю ширину колонки, как здоровые. */
  wide: boolean;
  items: RecordItem[];
}

const groupTitle = (id: string, fallback: string) => MODE_GROUPS.find((g) => g.id === id)?.group ?? fallback;

const LAYOUT: { id: ModeSheet['id']; title: string; lookId: string; wide: boolean; groups: string[] }[] = [
  { id: 'critic', title: groupTitle('critic', 'Критикующие режимы'), lookId: 'critic', wide: false, groups: ['critic'] },
  { id: 'child', title: groupTitle('child', 'Детские режимы'), lookId: 'child', wide: false, groups: ['child'] },
  { id: 'coping', title: 'Копинговые режимы', lookId: 'coping_avoidance', wide: true, groups: ['coping_surrender', 'coping_avoidance', 'coping_overcompensation'] },
  { id: 'healthy', title: groupTitle('healthy', 'Здоровые режимы'), lookId: 'healthy', wide: true, groups: ['healthy'] },
];

/** Режимы клиента по четырём листам бланка: все четыре всегда, пустой — с пустым списком. */
export function modeSheets(groups: RecordGroup[]): ModeSheet[] {
  return LAYOUT.map(({ groups: ids, ...sheet }) => ({
    ...sheet,
    items: ids.flatMap((id) => groups.find((g) => g.id === id)?.items ?? []),
  }));
}
