// Форма «Всего случая» и общие для его глав помощники.
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';

export interface FcLine { label?: string; text: string }
export interface FcItem { to: string; head?: string; tags?: string[]; lines?: FcLine[] }
export interface FcPart { id: string; title: string; hue: number; items: FcItem[] }
export interface FcName { to: string; name: string }
export interface FcCaseModel { schemas: FcName[]; copings: FcName[]; parts: FcPart[]; scales: string }

export const schemaName = (id: string) => getSchemaById(id)?.name.split(' / ')[0] ?? id;
export const modeName = (id: string) => getModeById(id)?.name ?? id;

export function lines(...pairs: [string, string | undefined][]): FcLine[] {
  return pairs.flatMap(([label, text]) => (text?.trim() ? [{ label: label || undefined, text: text.trim() }] : []));
}
/** Запись без единой строки и плашки не печатается. */
export const filled = (items: FcItem[]) => items.filter((i) => i.tags?.length || i.lines?.length);

export const CASE_NOTE = 'В записях могут быть личные подробности. Их стоит перечитать перед отправкой.';
