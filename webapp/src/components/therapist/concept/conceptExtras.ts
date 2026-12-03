import type { ClientDetail } from '../clientSheetTypes';
import { ysqFoldTitle } from './conceptHeadText';

/** Сверка с YSQ и история версий: открываются из меню «Ещё действия». */
export type ConceptExtra = 'ysq' | 'history';

type Source = Pick<ClientDetail, 'ysqSchemaIds' | 'activeSchemaIds' | 'concept'>;

export const extraTitle = (d: Source, which: ConceptExtra): string =>
  which === 'ysq' ? ysqFoldTitle(d.ysqSchemaIds.filter((id) => !d.activeSchemaIds.includes(id)).length) : `История версий · ${d.concept?.history?.length ?? 0}`;

/** Какие из двух есть у клиента: сверка — если пройден тест, история — если есть версии. */
export const availableExtras = (d: Source): ConceptExtra[] => [
  ...(d.ysqSchemaIds.length > 0 ? (['ysq'] as const) : []),
  ...((d.concept?.history?.length ?? 0) > 0 ? (['history'] as const) : []),
];
