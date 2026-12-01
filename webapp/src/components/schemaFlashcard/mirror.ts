import { STORAGE_KEY } from '../../../../shared/src/flashcard/modes';
import type { FlashcardEntry } from './types';

// Единственный писатель зеркала: удаление записи на сервере сбрасывает его целиком (локальные id не совпадают с серверными).
export function clearFlashcardMirror() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) { console.warn('flashcard mirror unavailable', e); }
}

export function writeFlashcardMirror(cards: FlashcardEntry[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cards)); } catch (e) { console.warn('flashcard mirror unavailable', e); }
}

