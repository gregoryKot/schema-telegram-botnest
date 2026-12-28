// Переход к листу «Справочника»: палитра ⌘K ведёт на /cabinet/guide с состоянием { guideSheet },
// справочник открывает лист и состояние очищает — «Назад» и перезагрузка его не повторяют.
import { useRouteStateOnce } from '../../hooks/useRouteStateOnce';
import { THERAPIST_NAV } from '../../components/appShell/navLook';
import type { Reference, ReferenceGroup, ReferenceItem } from './guideReferenceModel';
import { sheetClient } from './guideSheetClient';

export type GuideSheetTarget = Pick<ReferenceItem, 'kind' | 'id'> & { client?: string };

export const GUIDE_PATH = THERAPIST_NAV.guide.to;

/** Состояние маршрута для navigate(GUIDE_PATH, { state }); `from` — адрес, откуда зовут (sheetClient). */
export const guideSheetState = (item: GuideSheetTarget, from = '') => ({ guideSheet: { kind: item.kind, id: item.id, ...sheetClient(from) } });

function targetOf(state: unknown): GuideSheetTarget | null {
  const sheet = (state as { guideSheet?: Partial<GuideSheetTarget> } | null)?.guideSheet;
  return sheet && typeof sheet.kind === 'string' && typeof sheet.id === 'string' ? (sheet as GuideSheetTarget) : null;
}

/** Лист справочника по виду и id; такого нет — null. */
export function findReferenceEntry(ref: Reference, target: GuideSheetTarget): { item: ReferenceItem; group: ReferenceGroup } | null {
  for (const group of Object.values(ref).flat()) {
    const item = group.items.find((i) => i.kind === target.kind && i.id === target.id);
    if (item) return { item, group };
  }
  return null;
}
export const findReferenceItem = (ref: Reference, target: GuideSheetTarget): ReferenceItem | null => findReferenceEntry(ref, target)?.item ?? null;

/** Открывает лист из состояния маршрута — один раз на переход (useRouteStateOnce). */
export function useRouteGuideSheet(ref: Reference, open: (item: ReferenceItem) => void, pickClient?: (code: string) => void): void {
  useRouteStateOnce(targetOf, (target) => {
    const item = findReferenceItem(ref, target);
    if (item) { if (target.client) pickClient?.(target.client); open(item); }
  }, (target) => `${target.kind}:${target.id}`);
}
