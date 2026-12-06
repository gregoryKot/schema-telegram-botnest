import { createContext } from 'react';
import type { SheetBack } from './ConceptFullscreenSheet';

/** goBack ближайшего листа для содержимого: уход на другой экран сначала снимает записи листов (`{ whole: true }`). */
export const SheetBackContext = createContext<SheetBack | null>(null);
