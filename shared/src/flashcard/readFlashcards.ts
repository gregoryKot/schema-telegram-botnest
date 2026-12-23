// Локальный список карточек «Мне плохо»: чужая запись отбрасывается одна, остальные остаются.
import { isRecord, readLocalJson } from '../utils/localJson';
import type { FlashcardEntry } from './types';

const isList = (v: unknown): v is unknown[] => Array.isArray(v);

function isFlashcard(v: unknown): v is FlashcardEntry {
  return (
    isRecord(v) &&
    (typeof v.id === 'string' || typeof v.id === 'number') &&
    ['date', 'mode', 'reflection', 'needId', 'action'].every(
      (f) => typeof v[f] === 'string',
    )
  );
}

export function readFlashcards(key: string): FlashcardEntry[] {
  const list: unknown[] = readLocalJson(key, isList, []);
  return list.filter(isFlashcard);
}
