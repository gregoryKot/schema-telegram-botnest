import { api } from '../api';
import { clearFlashcardMirror } from './schemaFlashcard/mirror';
// Карточка режима дублируется в localStorage-зеркале — удаление на сервере сбрасывает и его.
export const deleteApi = {
  deleteBeliefCheck: (id: number) => api.deleteBeliefCheck(id),
  deleteLetter: (id: number) => api.deleteLetter(id),
  deletePhraseCheck: (id: number) => api.deletePhraseCheck(id),
  deleteFlashcard: (id: number) => api.deleteFlashcard(id).then(r => { clearFlashcardMirror(); return r; }),
  trackEvent: (n: string, m?: Record<string, unknown>) => api.trackEvent(n, m),
};
