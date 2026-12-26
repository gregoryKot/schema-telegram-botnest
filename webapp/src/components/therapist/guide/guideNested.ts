import { createContext, type MutableRefObject } from 'react';
import type { SheetBack } from '../ConceptFullscreenSheet';

/** Лист справочника открыт из другого листа: кнопка в шапке — «Назад» к нему, а не «Закрыть». */
export const GuideNestedContext = createContext(false);
/** Сюда лист любого вида кладёт свой goBack (GuidePage): им стопка закрывает его снаружи (useGuideStack, «журнал →»). */
export const GuideBackContext = createContext<MutableRefObject<SheetBack | null> | undefined>(undefined);
